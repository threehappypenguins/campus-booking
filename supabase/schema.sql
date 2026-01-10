-- Campus Classroom Booking System
-- Initial Schema (Draft - to be refined by database people)

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Classrooms table
CREATE TABLE classrooms (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  room_number VARCHAR(50) NOT NULL UNIQUE,
  building VARCHAR(100) NOT NULL,
  floor INTEGER NOT NULL,
  capacity INTEGER NOT NULL,
  total_workstations INTEGER NOT NULL,
  has_projector BOOLEAN DEFAULT false,
  has_whiteboard BOOLEAN DEFAULT false,
  map_x_coordinate DECIMAL(10, 2),
  map_y_coordinate DECIMAL(10, 2),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Class schedule (dummy data for when rooms are occupied by classes)
CREATE TABLE class_schedule (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  classroom_id UUID REFERENCES classrooms(id) ON DELETE CASCADE,
  course_code VARCHAR(50) NOT NULL,
  course_name VARCHAR(200) NOT NULL,
  day_of_week INTEGER NOT NULL, -- 0 = Sunday, 1 = Monday, etc.
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Users table (simplified for hackathon)
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email VARCHAR(255) NOT NULL UNIQUE,
  full_name VARCHAR(200) NOT NULL,
  is_staff BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Bookings table
CREATE TABLE bookings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  classroom_id UUID REFERENCES classrooms(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  booking_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  is_full_room BOOLEAN DEFAULT false, -- true = entire room, false = single workstation
  workstation_number INTEGER, -- NULL if is_full_room = true
  purpose VARCHAR(500),
  status VARCHAR(50) DEFAULT 'active', -- active, cancelled, completed
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for better query performance
CREATE INDEX idx_bookings_classroom_date ON bookings(classroom_id, booking_date);
CREATE INDEX idx_bookings_user ON bookings(user_id);
CREATE INDEX idx_class_schedule_classroom ON class_schedule(classroom_id);
CREATE INDEX idx_classrooms_building ON classrooms(building);

-- Add a constraint to prevent double bookings
CREATE UNIQUE INDEX unique_full_room_booking 
  ON bookings(classroom_id, booking_date, start_time) 
  WHERE is_full_room = true;

-- Comments for documentation
COMMENT ON TABLE classrooms IS 'Physical classrooms available for booking';
COMMENT ON TABLE class_schedule IS 'Regular class schedule (blocks when rooms are unavailable)';
COMMENT ON TABLE users IS 'Students and staff who can make bookings';
COMMENT ON TABLE bookings IS 'Individual bookings made by users';

-- Note: Database people should add:
-- 1. Function to check for booking conflicts
-- 2. Trigger to update updated_at timestamps
-- 3. Seed data for testing
-- 4. Additional constraints as needed