-- 1. EXTENSIONS (The "Smart" Tools)
-- We need these for the advanced double-booking protection
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "btree_gist"; 

-- 2. TYPES (Dropdown Menus)
-- Created first so the tables can use them
CREATE TYPE room_category AS ENUM ('lab', 'classroom', 'office', 'study_space', 'washroom');
CREATE TYPE booking_status AS ENUM ('active', 'cancelled', 'completed');

-- 3. WINGS (New Table - Represents the Building)
CREATE TABLE wings (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,       -- e.g. 'D-Wing'
    floor INT NOT NULL,       -- e.g. 1
    UNIQUE(name, floor)
);

-- 4. ROOMS (Replaces 'classrooms')
CREATE TABLE rooms (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    wing_id INT REFERENCES wings(id),  -- Links to the Wing table
    room_number VARCHAR(50) NOT NULL, 
    
    -- Visuals (Kept from your draft)
    map_x_coordinate DECIMAL(10, 2),
    map_y_coordinate DECIMAL(10, 2),
    
    -- New Features for Rubric
    category room_category NOT NULL DEFAULT 'classroom',
    capacity INTEGER DEFAULT 30,
    has_projector BOOLEAN DEFAULT false,
    is_accessible BOOLEAN DEFAULT TRUE, -- ACCESSIBILITY WIN!
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. PROFILES (Replaces 'users')
-- This links directly to Supabase's secure user system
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
    start_time TIMESTAMP WITH TIME ZONE NOT NULL,
    end_time TIMESTAMP WITH TIME ZONE NOT NULL,

    -- Rule 1: End time must be after start time
    CONSTRAINT valid_time_range CHECK (end_time > start_time),

    -- Rule 2: INNOVATION SCORE (The "No Overlap" Guard)
    -- This replaces your old 'UNIQUE INDEX' with something much smarter.
    CONSTRAINT no_overlap EXCLUDE USING gist (
        room_id WITH =,
        tstzrange(start_time, end_time) WITH &&
    )
);

-- 7. SECURITY (Row Level Security)
-- This makes your app "Professional" by protecting data
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "View all bookings" ON bookings FOR SELECT USING (true);
CREATE POLICY "Create own booking" ON bookings FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Delete own booking" ON bookings FOR DELETE USING (auth.uid() = user_id);