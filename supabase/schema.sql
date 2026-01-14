-- =============================================
-- ENHANCED SCHEMA FOR WORKSTATION BOOKINGS
-- =============================================

-- 0. CLEAN SLATE (Makes this script re-runnable)
DROP TABLE IF EXISTS bookings CASCADE;
DROP TABLE IF EXISTS rooms CASCADE;
DROP TABLE IF EXISTS profiles CASCADE;
DROP TABLE IF EXISTS wings CASCADE;
DROP FUNCTION IF EXISTS has_bookings_in_range CASCADE;
DROP FUNCTION IF EXISTS get_available_workstations CASCADE;
DROP FUNCTION IF EXISTS validate_booking CASCADE;
DROP FUNCTION IF EXISTS update_updated_at_column CASCADE;
DROP TYPE IF EXISTS booking_type CASCADE;
DROP TYPE IF EXISTS booking_status CASCADE;
DROP TYPE IF EXISTS room_category CASCADE;

-- 1. EXTENSIONS (The "Smart" Tools)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "btree_gist"; 

-- 2. TYPES (Dropdown Menus)
CREATE TYPE room_category AS ENUM ('lab', 'classroom', 'office', 'study_space', 'washroom');
CREATE TYPE booking_status AS ENUM ('active', 'cancelled', 'completed');
CREATE TYPE booking_type AS ENUM ('workstation', 'entire_room');

-- 3. WINGS (Building Structure)
CREATE TABLE wings (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,       -- e.g. 'D-Wing'
    floor INT NOT NULL,       -- e.g. 1
    UNIQUE(name, floor)
);

-- 4. ROOMS (Enhanced with workstation tracking)
CREATE TABLE rooms (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    wing_id INT REFERENCES wings(id),  -- Links to the Wing table
    room_number VARCHAR(50) NOT NULL, 
    
    -- Map coordinates
    map_x_coordinate DECIMAL(10, 2),
    map_y_coordinate DECIMAL(10, 2),
    
    -- Room features
    category room_category NOT NULL DEFAULT 'classroom',
    capacity INTEGER, -- NULL means no workstations (e.g., washrooms)
    has_projector BOOLEAN DEFAULT false,
    is_accessible BOOLEAN DEFAULT TRUE,
    
    -- Workstation booking control
    allows_workstation_booking BOOLEAN GENERATED ALWAYS AS (
        capacity IS NOT NULL AND capacity > 0 AND category IN ('lab', 'classroom', 'study_space')
    ) STORED,
    allows_entire_room_booking BOOLEAN GENERATED ALWAYS AS (
        category IN ('lab', 'classroom', 'study_space')
    ) STORED,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    UNIQUE(wing_id, room_number)
);

-- 5. PROFILES (User Management)
CREATE TABLE profiles (
    id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
    email VARCHAR(255),
    full_name VARCHAR(200),
    is_staff BOOLEAN DEFAULT false
);

-- 6. BOOKINGS (The Logic)
CREATE TABLE bookings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    room_id UUID REFERENCES rooms(id) NOT NULL,
    user_id UUID REFERENCES auth.users(id) NOT NULL,
    
    title VARCHAR(500) DEFAULT 'Student Booking',
    status booking_status DEFAULT 'active',
    booking_type booking_type NOT NULL,
    
    -- Workstation tracking
    workstations_booked INTEGER DEFAULT 1, -- How many workstations this booking uses
    
    start_time TIMESTAMP WITH TIME ZONE NOT NULL,
    end_time TIMESTAMP WITH TIME ZONE NOT NULL,

    -- Basic validation
    CONSTRAINT valid_time_range CHECK (end_time > start_time),
    CONSTRAINT valid_workstation_count CHECK (
        workstations_booked > 0 AND 
        (booking_type = 'entire_room' OR workstations_booked >= 1)
    ),
    
    -- Prevent overlapping entire_room bookings for the same room
    CONSTRAINT no_entire_room_overlap EXCLUDE USING gist (
        room_id WITH =,
        tstzrange(start_time, end_time) WITH &&
    ) WHERE (booking_type = 'entire_room' AND status = 'active')
);

-- Create an index for efficient queries
CREATE INDEX IF NOT EXISTS idx_bookings_room_time_status ON bookings(room_id, start_time, end_time, status) 
WHERE status = 'active';

CREATE INDEX IF NOT EXISTS idx_bookings_active_workstation ON bookings(room_id, booking_type, status) 
WHERE status = 'active' AND booking_type = 'workstation';

-- =============================================
-- 7. VALIDATION FUNCTIONS
-- =============================================

-- Function to check if a room has any bookings in a time range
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

-- Function to get available workstations for a time range
CREATE OR REPLACE FUNCTION get_available_workstations(
    p_room_id UUID,
    p_start_time TIMESTAMPTZ,
    p_end_time TIMESTAMPTZ,
    p_exclude_booking_id UUID DEFAULT NULL
) RETURNS INTEGER AS $$
DECLARE
    v_total_capacity INTEGER;
    v_booked_workstations INTEGER;
    v_has_entire_room_booking BOOLEAN;
BEGIN
    -- Get room capacity
    SELECT capacity INTO v_total_capacity
    FROM rooms
    WHERE id = p_room_id;
    
    -- If no capacity or capacity is 0, return 0
    IF v_total_capacity IS NULL OR v_total_capacity = 0 THEN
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
    
    -- Calculate maximum overlapping workstation bookings
    -- We need to find the point in time with the most concurrent bookings
    SELECT COALESCE(MAX(concurrent_bookings), 0) INTO v_booked_workstations
    FROM (
        SELECT SUM(workstations_booked) as concurrent_bookings
        FROM bookings
        WHERE room_id = p_room_id
        AND status = 'active'
        AND booking_type = 'workstation'
        AND tstzrange(start_time, end_time) && tstzrange(p_start_time, p_end_time)
        AND (p_exclude_booking_id IS NULL OR id != p_exclude_booking_id)
        GROUP BY start_time, end_time
    ) subquery;
    
    RETURN v_total_capacity - v_booked_workstations;
END;
$$ LANGUAGE plpgsql;

-- Function to validate booking before insert/update
CREATE OR REPLACE FUNCTION validate_booking() RETURNS TRIGGER AS $$
DECLARE
    v_room_capacity INTEGER;
    v_allows_workstation BOOLEAN;
    v_allows_entire_room BOOLEAN;
    v_available_workstations INTEGER;
    v_has_any_booking BOOLEAN;
BEGIN
    -- Only validate active bookings
    IF NEW.status != 'active' THEN
        RETURN NEW;
    END IF;
    
    -- Get room information
    SELECT capacity, allows_workstation_booking, allows_entire_room_booking
    INTO v_room_capacity, v_allows_workstation, v_allows_entire_room
    FROM rooms
    WHERE id = NEW.room_id;
    
    -- Validate booking type is allowed for this room
    IF NEW.booking_type = 'workstation' AND NOT v_allows_workstation THEN
        RAISE EXCEPTION 'This room does not support workstation bookings';
    END IF;
    
    IF NEW.booking_type = 'entire_room' AND NOT v_allows_entire_room THEN
        RAISE EXCEPTION 'This room does not support entire room bookings';
    END IF;
    
    -- For workstation bookings
    IF NEW.booking_type = 'workstation' THEN
        -- Check if workstations requested exceeds room capacity
        IF NEW.workstations_booked > v_room_capacity THEN
            RAISE EXCEPTION 'Requested workstations (%) exceeds room capacity (%)', 
                NEW.workstations_booked, v_room_capacity;
        END IF;
        
        -- Check available workstations
        v_available_workstations := get_available_workstations(
            NEW.room_id, 
            NEW.start_time, 
            NEW.end_time,
            NEW.id  -- Exclude current booking if updating
        );
        
        IF NEW.workstations_booked > v_available_workstations THEN
            RAISE EXCEPTION 'Not enough workstations available. Requested: %, Available: %', 
                NEW.workstations_booked, v_available_workstations;
        END IF;
    END IF;
    
    -- For entire room bookings
    IF NEW.booking_type = 'entire_room' THEN
        -- Check if there are any bookings (workstation or entire) during this time
        v_has_any_booking := has_bookings_in_range(
            NEW.room_id,
            NEW.start_time,
            NEW.end_time,
            NEW.id  -- Exclude current booking if updating
        );
        
        IF v_has_any_booking THEN
            RAISE EXCEPTION 'Cannot book entire room - there are existing bookings during this time';
        END IF;
        
        -- Set workstations_booked to full capacity for entire room bookings
        NEW.workstations_booked := v_room_capacity;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger
DROP TRIGGER IF EXISTS validate_booking_trigger ON bookings;
CREATE TRIGGER validate_booking_trigger
    BEFORE INSERT OR UPDATE ON bookings
    FOR EACH ROW
    EXECUTE FUNCTION validate_booking();

-- Trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_bookings_updated_at ON bookings;
CREATE TRIGGER update_bookings_updated_at
    BEFORE UPDATE ON bookings
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- =============================================
-- 8. SECURITY (Row Level Security)
-- =============================================

-- Enable RLS
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE wings ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Bookings policies
DROP POLICY IF EXISTS "Anyone can view active bookings" ON bookings;
CREATE POLICY "Anyone can view active bookings" 
    ON bookings FOR SELECT 
    USING (status = 'active' OR auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can create their own bookings" ON bookings;
CREATE POLICY "Users can create their own bookings" 
    ON bookings FOR INSERT 
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own bookings" ON bookings;
CREATE POLICY "Users can update their own bookings" 
    ON bookings FOR UPDATE 
    USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own bookings" ON bookings;
CREATE POLICY "Users can delete their own bookings" 
    ON bookings FOR DELETE 
    USING (auth.uid() = user_id);

-- Rooms policies (read-only for most users)
DROP POLICY IF EXISTS "Anyone can view rooms" ON rooms;
CREATE POLICY "Anyone can view rooms" 
    ON rooms FOR SELECT 
    USING (true);

-- Wings policies (read-only)
DROP POLICY IF EXISTS "Anyone can view wings" ON wings;
CREATE POLICY "Anyone can view wings" 
    ON wings FOR SELECT 
    USING (true);

-- Profiles policies
DROP POLICY IF EXISTS "Users can view all profiles" ON profiles;
CREATE POLICY "Users can view all profiles" 
    ON profiles FOR SELECT 
    USING (true);

DROP POLICY IF EXISTS "Users can update their own profile" ON profiles;
CREATE POLICY "Users can update their own profile" 
    ON profiles FOR UPDATE 
    USING (auth.uid() = id);

-- =============================================
-- 9. HELPER VIEWS
-- =============================================

-- View to see room availability summary
CREATE OR REPLACE VIEW room_booking_summary AS
SELECT 
    r.id as room_id,
    r.room_number,
    r.category,
    r.capacity,
    r.allows_workstation_booking,
    r.allows_entire_room_booking,
    COUNT(DISTINCT b.id) FILTER (WHERE b.status = 'active' AND b.end_time > NOW()) as active_future_bookings,
    COUNT(DISTINCT b.id) FILTER (WHERE b.status = 'active' AND b.booking_type = 'entire_room' AND b.end_time > NOW()) as entire_room_bookings
FROM rooms r
LEFT JOIN bookings b ON r.id = b.room_id
GROUP BY r.id, r.room_number, r.category, r.capacity, r.allows_workstation_booking, r.allows_entire_room_booking;