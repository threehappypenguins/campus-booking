-- =============================================
-- ROOM BOOKING SYSTEM - COMPLETE SCHEMA
-- Campus Room Booking App for NSCC Hackathon
-- =============================================
-- 
-- This is the MASTER schema file. Run this FIRST.
-- It creates all tables, functions, triggers, and security policies.
--
-- Execution order:
-- 1. THIS FILE (01-schema.sql)
-- 2. 02-seed-data.sql
-- 3. 03-seed-users-and-bookings.sql
-- =============================================

-- =============================================
-- 0. CLEAN SLATE (Makes this script re-runnable)
-- =============================================

-- Drop tables
DROP TABLE IF EXISTS inventory_items CASCADE;
DROP TABLE IF EXISTS bookings CASCADE;
DROP TABLE IF EXISTS booking_shares CASCADE;
DROP TABLE IF EXISTS rooms CASCADE;
DROP TABLE IF EXISTS profiles CASCADE;
DROP TABLE IF EXISTS wings CASCADE;

-- Drop functions
DROP FUNCTION IF EXISTS has_bookings_in_range CASCADE;
DROP FUNCTION IF EXISTS get_available_workstations CASCADE;
DROP FUNCTION IF EXISTS validate_booking CASCADE;
DROP FUNCTION IF EXISTS update_updated_at_column CASCADE;
DROP FUNCTION IF EXISTS check_future_booking CASCADE;
DROP FUNCTION IF EXISTS handle_new_user CASCADE;
DROP FUNCTION IF EXISTS get_shared_booking CASCADE;

-- Drop triggers
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Drop types
DROP TYPE IF EXISTS booking_type CASCADE;
DROP TYPE IF EXISTS booking_status CASCADE;
DROP TYPE IF EXISTS room_category CASCADE;

-- Drop views
DROP VIEW IF EXISTS room_booking_summary CASCADE;

-- =============================================
-- 1. EXTENSIONS AND TIMEZONE CONFIGURATION
-- =============================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "btree_gist";

-- Set database timezone to Atlantic Time (handles AST/ADT automatically)
-- This ensures all NOW(), CURRENT_TIMESTAMP, etc. return Atlantic Time
ALTER DATABASE postgres SET timezone TO 'America/Halifax';

-- For current session (in case ALTER DATABASE doesn't apply immediately)
SET timezone TO 'America/Halifax';

-- =============================================
-- 2. CUSTOM TYPES
-- =============================================

CREATE TYPE room_category AS ENUM ('lab', 'classroom', 'office', 'project_room', 'washroom');
CREATE TYPE booking_status AS ENUM ('active', 'checked-in', 'cancelled', 'completed');
CREATE TYPE booking_type AS ENUM ('workstation', 'entire_room');

-- =============================================
-- 3. TABLES
-- =============================================

-- 3.1 WINGS (Building Structure)
CREATE TABLE wings (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    floor INT NOT NULL,
    UNIQUE(name, floor)
);

-- 3.2 ROOMS
CREATE TABLE rooms (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    wing_id INT REFERENCES wings(id),
    room_number VARCHAR(50) NOT NULL,
    
    -- Map coordinates
    map_x_coordinate DECIMAL(10, 2),
    map_y_coordinate DECIMAL(10, 2),
    
    -- Room features
    category room_category NOT NULL DEFAULT 'classroom',
    workstations INTEGER, -- Number of workstations (NULL for non-bookable rooms)
    has_projector BOOLEAN DEFAULT false,
    is_accessible BOOLEAN DEFAULT TRUE,
    
    -- Workstation booking control (computed columns)
    allows_workstation_booking BOOLEAN GENERATED ALWAYS AS (
        workstations IS NOT NULL AND workstations > 0 AND category IN ('lab', 'classroom')
    ) STORED,
    allows_entire_room_booking BOOLEAN GENERATED ALWAYS AS (
        category IN ('lab', 'classroom', 'project_room')
    ) STORED,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    UNIQUE(wing_id, room_number)
);

-- 3.3 PROFILES (User Management)
CREATE TABLE profiles (
    id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
    email VARCHAR(255),
    full_name VARCHAR(200),
    is_staff BOOLEAN DEFAULT false
);

-- 3.4 BOOKINGS
CREATE TABLE bookings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    room_id UUID REFERENCES rooms(id) NOT NULL,
    user_id UUID REFERENCES auth.users(id) NOT NULL,
    
    status booking_status DEFAULT 'active',
    booking_type booking_type NOT NULL,
    
    start_time TIMESTAMP WITH TIME ZONE NOT NULL,
    end_time TIMESTAMP WITH TIME ZONE NOT NULL,

    -- Basic validation
    CONSTRAINT valid_time_range CHECK (end_time > start_time),
    
    -- Prevent overlapping entire_room bookings for the same room
    CONSTRAINT no_entire_room_overlap EXCLUDE USING gist (
        room_id WITH =,
        tstzrange(start_time, end_time) WITH &&
    ) WHERE (booking_type = 'entire_room' AND status = 'active')
);

-- 3.5 BOOKING SHARES (Public read-only links)
CREATE TABLE booking_shares (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    booking_id UUID REFERENCES bookings(id) ON DELETE CASCADE NOT NULL,
    token UUID UNIQUE NOT NULL DEFAULT uuid_generate_v4(),
    created_by UUID REFERENCES auth.users(id) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    expires_at TIMESTAMP WITH TIME ZONE,
    revoked_at TIMESTAMP WITH TIME ZONE
);

-- 3.6 INVENTORY ITEMS
CREATE TABLE inventory_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    room_id UUID REFERENCES rooms(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('computer', 'projector', '3d_printer', 'tool', 'networking', 'furniture')),
    status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'maintenance', 'broken', 'missing')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =============================================
-- 4. INDEXES (Performance Optimization)
-- =============================================

CREATE INDEX idx_bookings_room_time_status ON bookings(room_id, start_time, end_time, status) 
WHERE status = 'active';

CREATE INDEX idx_bookings_active_workstation ON bookings(room_id, booking_type, status) 
WHERE status = 'active' AND booking_type = 'workstation';

CREATE INDEX idx_bookings_user_id ON bookings(user_id);

CREATE INDEX idx_booking_shares_token ON booking_shares(token);
CREATE INDEX idx_booking_shares_booking_id ON booking_shares(booking_id);

-- =============================================
-- 5. VALIDATION FUNCTIONS
-- =============================================

-- 5.1 Check if room has bookings in time range
CREATE OR REPLACE FUNCTION has_bookings_in_range(
    p_room_id UUID,
    p_start_time TIMESTAMPTZ,
    p_end_time TIMESTAMPTZ,
    p_exclude_booking_id UUID DEFAULT NULL
) RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM bookings
        WHERE room_id = p_room_id
        AND status = 'active'
        AND tstzrange(start_time, end_time) && tstzrange(p_start_time, p_end_time)
        AND (p_exclude_booking_id IS NULL OR id != p_exclude_booking_id)
    );
END;
$$ LANGUAGE plpgsql;

-- 5.2 Get available workstations for time range
CREATE OR REPLACE FUNCTION get_available_workstations(
    p_room_id UUID,
    p_start_time TIMESTAMPTZ,
    p_end_time TIMESTAMPTZ,
    p_exclude_booking_id UUID DEFAULT NULL
) RETURNS INTEGER AS $$
DECLARE
    v_total_workstations INTEGER;
    v_booked_workstations INTEGER;
    v_has_entire_room_booking BOOLEAN;
BEGIN
    -- Get room workstations
    SELECT workstations INTO v_total_workstations
    FROM rooms
    WHERE id = p_room_id;
    
    -- If no workstations or 0, return 0
    IF v_total_workstations IS NULL OR v_total_workstations = 0 THEN
        RETURN 0;
    END IF;
    
    -- Check if there's an entire room booking during this time
    SELECT EXISTS (
        SELECT 1 FROM bookings
        WHERE room_id = p_room_id
        AND status = 'active'
        AND booking_type = 'entire_room'
        AND tstzrange(start_time, end_time) && tstzrange(p_start_time, p_end_time)
        AND (p_exclude_booking_id IS NULL OR id != p_exclude_booking_id)
    ) INTO v_has_entire_room_booking;
    
    -- If entire room is booked, no workstations available
    IF v_has_entire_room_booking THEN
        RETURN 0;
    END IF;
    
    -- Count overlapping workstation bookings (each booking = 1 workstation)
    SELECT COUNT(*) INTO v_booked_workstations
    FROM bookings
    WHERE room_id = p_room_id
    AND status = 'active'
    AND booking_type = 'workstation'
    AND tstzrange(start_time, end_time) && tstzrange(p_start_time, p_end_time)
    AND (p_exclude_booking_id IS NULL OR id != p_exclude_booking_id);
    
    RETURN v_total_workstations - v_booked_workstations;
END;
$$ LANGUAGE plpgsql;

-- 5.3 Validate booking before insert/update
CREATE OR REPLACE FUNCTION validate_booking() RETURNS TRIGGER AS $$
DECLARE
    v_room_workstations INTEGER;
    v_allows_workstation BOOLEAN;
    v_allows_entire_room BOOLEAN;
    v_available_workstations INTEGER;
    v_has_any_booking BOOLEAN;
    v_has_user_overlap BOOLEAN;
BEGIN
    -- Only validate active bookings
    IF NEW.status != 'active' THEN
        RETURN NEW;
    END IF;

    -- Prevent a user from booking overlapping times in any room
    SELECT EXISTS (
        SELECT 1 FROM bookings
        WHERE user_id = NEW.user_id
        AND status IN ('active', 'checked-in')
        AND tstzrange(start_time, end_time) && tstzrange(NEW.start_time, NEW.end_time)
        AND (NEW.id IS NULL OR id != NEW.id)
    ) INTO v_has_user_overlap;

    IF v_has_user_overlap THEN
        RAISE EXCEPTION 'User already has an active booking during this time';
    END IF;
    
    -- Get room information
    SELECT workstations, allows_workstation_booking, allows_entire_room_booking
    INTO v_room_workstations, v_allows_workstation, v_allows_entire_room
    FROM rooms
    WHERE id = NEW.room_id;
    
    -- Validate booking type is allowed for this room
    IF NEW.booking_type = 'workstation' AND NOT v_allows_workstation THEN
        RAISE EXCEPTION 'This room does not support workstation bookings';
    END IF;
    
    IF NEW.booking_type = 'entire_room' AND NOT v_allows_entire_room THEN
        RAISE EXCEPTION 'This room does not support entire room bookings';
    END IF;
    
    -- For workstation bookings: check availability (each booking = 1 workstation)
    IF NEW.booking_type = 'workstation' THEN
        v_available_workstations := get_available_workstations(
            NEW.room_id, 
            NEW.start_time, 
            NEW.end_time,
            NEW.id
        );
        
        IF v_available_workstations < 1 THEN
            RAISE EXCEPTION 'No workstations available for this time slot';
        END IF;
    END IF;
    
    -- For entire room bookings: check no other bookings exist
    IF NEW.booking_type = 'entire_room' THEN
        v_has_any_booking := has_bookings_in_range(
            NEW.room_id,
            NEW.start_time,
            NEW.end_time,
            NEW.id
        );
        
        IF v_has_any_booking THEN
            RAISE EXCEPTION 'Cannot book entire room - there are existing bookings during this time';
        END IF;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 5.4 Future booking check (no past bookings)
CREATE OR REPLACE FUNCTION check_future_booking() RETURNS TRIGGER AS $$
DECLARE
    now_time TIMESTAMPTZ;
    rounded_time TIMESTAMPTZ;
    current_minutes INTEGER;
    rounded_minutes INTEGER;
BEGIN
    -- Get current time in Halifax timezone
    -- This automatically handles AST (UTC-4) and ADT (UTC-3)
    now_time := NOW() AT TIME ZONE 'America/Halifax' AT TIME ZONE 'America/Halifax';
    
    -- Extract minutes and round down to nearest 30-minute block
    current_minutes := EXTRACT(MINUTE FROM now_time)::INTEGER;
    rounded_minutes := (current_minutes / 30) * 30;
    
    -- Create rounded time (beginning of current 30-min block)
    rounded_time := date_trunc('hour', now_time) + (rounded_minutes || ' minutes')::INTERVAL;
    
    -- Convert booking start time to Halifax timezone for comparison
    IF (NEW.start_time AT TIME ZONE 'America/Halifax') < rounded_time THEN
        RAISE EXCEPTION 'You cannot create a booking in the past. Please select a current or future time slot.';
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 5.5 Update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column() RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 5.6 Create profile when user signs up
CREATE OR REPLACE FUNCTION handle_new_user() RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, email, full_name)
    VALUES (
        NEW.id, 
        NEW.email, 
        NEW.raw_user_meta_data->>'full_name'
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 5.7 Public read-only booking lookup by share token
CREATE OR REPLACE FUNCTION get_shared_booking(
    p_token UUID
) RETURNS TABLE (
    booking_id UUID,
    status booking_status,
    booking_type booking_type,
    start_time TIMESTAMPTZ,
    end_time TIMESTAMPTZ,
    room_id UUID,
    room_number VARCHAR(50),
    category room_category,
    workstations INTEGER,
    has_projector BOOLEAN,
    is_accessible BOOLEAN,
    wing_name TEXT,
    wing_floor INT
) AS $$
    SELECT
        b.id,
        b.status,
        b.booking_type,
        b.start_time,
        b.end_time,
        r.id,
        r.room_number,
        r.category,
        r.workstations,
        r.has_projector,
        r.is_accessible,
        w.name,
        w.floor
    FROM booking_shares s
    JOIN bookings b ON b.id = s.booking_id
    JOIN rooms r ON r.id = b.room_id
    LEFT JOIN wings w ON w.id = r.wing_id
    WHERE s.token = p_token
      AND s.revoked_at IS NULL
      AND (s.expires_at IS NULL OR s.expires_at > NOW());
$$ LANGUAGE sql SECURITY DEFINER SET search_path = public;

-- =============================================
-- 6. TRIGGERS
-- =============================================

-- 6.1 Validate booking constraints
CREATE TRIGGER validate_booking_trigger
    BEFORE INSERT OR UPDATE ON bookings
    FOR EACH ROW
    EXECUTE FUNCTION validate_booking();

-- 6.2 Prevent past bookings
CREATE TRIGGER enforce_future_booking
    BEFORE INSERT ON bookings
    FOR EACH ROW
    EXECUTE FUNCTION check_future_booking();

-- 6.3 Update timestamp on booking changes
CREATE TRIGGER update_bookings_updated_at
    BEFORE UPDATE ON bookings
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- 6.4 Create profile when user signs up
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION handle_new_user();

-- =============================================
-- 7. ROW LEVEL SECURITY (RLS)
-- =============================================

-- 7.1 Enable RLS on all tables
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE booking_shares ENABLE ROW LEVEL SECURITY;
ALTER TABLE rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE wings ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_items ENABLE ROW LEVEL SECURITY;

-- 7.2 BOOKINGS POLICIES
DROP POLICY IF EXISTS "Users can view their bookings and active bookings" ON bookings;
CREATE POLICY "Users can view their bookings and active bookings"
    ON bookings FOR SELECT
    TO authenticated
    USING (auth.uid() = user_id OR status = 'active');

DROP POLICY IF EXISTS "Users can create their own bookings" ON bookings;
CREATE POLICY "Users can create their own bookings"
    ON bookings FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own bookings" ON bookings;
CREATE POLICY "Users can update their own bookings"
    ON bookings FOR UPDATE
    TO authenticated
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own bookings" ON bookings;
CREATE POLICY "Users can delete their own bookings"
    ON bookings FOR DELETE
    TO authenticated
    USING (auth.uid() = user_id);

-- 7.2.1 BOOKING SHARES POLICIES
DROP POLICY IF EXISTS "Owners can manage booking shares" ON booking_shares;
CREATE POLICY "Owners can manage booking shares"
    ON booking_shares
    FOR ALL
    TO authenticated
    USING (created_by = auth.uid())
    WITH CHECK (
        created_by = auth.uid()
        AND EXISTS (
            SELECT 1
            FROM bookings b
            WHERE b.id = booking_id
              AND b.user_id = auth.uid()
        )
    );

-- 7.3 ROOMS POLICIES
DROP POLICY IF EXISTS "Authenticated users can view all rooms" ON rooms;
CREATE POLICY "Authenticated users can view all rooms"
    ON rooms FOR SELECT
    TO authenticated
    USING (true);

-- 7.4 WINGS POLICIES
DROP POLICY IF EXISTS "Authenticated users can view all wings" ON wings;
CREATE POLICY "Authenticated users can view all wings"
    ON wings FOR SELECT
    TO authenticated
    USING (true);

-- 7.5 PROFILES POLICIES
DROP POLICY IF EXISTS "Users can view their own profile" ON profiles;
CREATE POLICY "Users can view their own profile"
    ON profiles FOR SELECT
    TO authenticated
    USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update their own profile" ON profiles;
CREATE POLICY "Users can update their own profile"
    ON profiles FOR UPDATE
    TO authenticated
    USING (auth.uid() = id)
    WITH CHECK (auth.uid() = id);

-- 7.6 INVENTORY POLICIES
DROP POLICY IF EXISTS "Public Inventory Access" ON inventory_items;
CREATE POLICY "Public Inventory Access"
    ON inventory_items FOR SELECT
    TO authenticated
    USING (true);

DROP POLICY IF EXISTS "Allow All Inserts" ON inventory_items;
CREATE POLICY "Allow All Inserts"
    ON inventory_items FOR INSERT
    TO authenticated
    WITH CHECK (true);

-- Allow public execution of share lookup
GRANT EXECUTE ON FUNCTION get_shared_booking(UUID) TO anon, authenticated;

-- =============================================
-- 8. HELPER VIEWS
-- =============================================

CREATE OR REPLACE VIEW room_booking_summary AS
SELECT 
    r.id as room_id,
    r.room_number,
    r.category,
    r.workstations,
    r.allows_workstation_booking,
    r.allows_entire_room_booking,
    COUNT(DISTINCT b.id) FILTER (WHERE b.status = 'active' AND b.end_time > NOW()) as active_future_bookings,
    COUNT(DISTINCT b.id) FILTER (WHERE b.status = 'active' AND b.booking_type = 'entire_room' AND b.end_time > NOW()) as entire_room_bookings
FROM rooms r
LEFT JOIN bookings b ON r.id = b.room_id
GROUP BY r.id, r.room_number, r.category, r.workstations, r.allows_workstation_booking, r.allows_entire_room_booking;

-- =============================================
-- SUCCESS MESSAGE
-- =============================================

DO $$
BEGIN
    RAISE NOTICE 'Schema created successfully!';
    RAISE NOTICE 'Next step: Run 02-seed-data.sql';
END $$;