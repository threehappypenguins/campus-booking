-- =============================================
-- SEED DATA (D-Wing Hackathon Edition)
-- Capacity = number of workstations available
-- =============================================

-- 1. WINGS (The Physical Structure)
INSERT INTO wings (name, floor) VALUES 
('D-Wing', 1),
('D-Wing', 2),
('D-Wing', 3)
ON CONFLICT (name, floor) DO NOTHING;

-- 2. ROOMS (The Map Data)
-- Uses a DO block to automatically find Wing IDs

DO $$
DECLARE
    wing_d1_id INT;
    wing_d2_id INT;
    wing_d3_id INT;
BEGIN
    -- Fetch wing IDs
    SELECT id INTO wing_d1_id FROM wings WHERE name = 'D-Wing' AND floor = 1;
    SELECT id INTO wing_d2_id FROM wings WHERE name = 'D-Wing' AND floor = 2;
    SELECT id INTO wing_d3_id FROM wings WHERE name = 'D-Wing' AND floor = 3;

    -- Clear old rooms for these wings
    DELETE FROM rooms WHERE wing_id IN (wing_d1_id, wing_d2_id, wing_d3_id);

    -- ==========================================
    -- FLOOR 1 ROOMS
    -- ==========================================
    
    -- Classrooms (capacity = number of workstations)
    INSERT INTO rooms (wing_id, room_number, category, capacity, is_accessible, has_projector) VALUES
    (wing_d1_id, 'D125', 'classroom', 40, true, true),
    (wing_d1_id, 'D127', 'classroom', 40, true, true);
    
    -- Lab
    INSERT INTO rooms (wing_id, room_number, category, capacity, is_accessible, has_projector) VALUES
    (wing_d1_id, 'D124', 'lab', 30, true, true);

    -- ==========================================
    -- FLOOR 2 ROOMS
    -- ==========================================
    
    -- Labs
    INSERT INTO rooms (wing_id, room_number, category, capacity, is_accessible, has_projector) VALUES
    (wing_d2_id, 'D209', 'lab', 25, true, false),
    (wing_d2_id, 'D210', 'lab', 25, true, false),
    (wing_d2_id, 'D213', 'lab', 30, true, true);
    
    -- Classrooms
    INSERT INTO rooms (wing_id, room_number, category, capacity, is_accessible, has_projector) VALUES
    (wing_d2_id, 'D212', 'classroom', 35, true, true),
    (wing_d2_id, 'D225', 'classroom', 35, true, true),
    (wing_d2_id, 'D226', 'classroom', 35, true, true),
    (wing_d2_id, 'D227', 'classroom', 35, true, true);
    
    -- Study space
    INSERT INTO rooms (wing_id, room_number, category, capacity, is_accessible, has_projector) VALUES
    (wing_d2_id, 'D239', 'study_space', 20, true, false);

    -- ==========================================
    -- FLOOR 3 ROOMS
    -- ==========================================
    
    -- Lab
    INSERT INTO rooms (wing_id, room_number, category, capacity, is_accessible, has_projector) VALUES
    (wing_d3_id, 'D312', 'lab', 30, true, true);
    
    -- Classrooms
    INSERT INTO rooms (wing_id, room_number, category, capacity, is_accessible, has_projector) VALUES
    (wing_d3_id, 'D313', 'classroom', 40, true, true),
    (wing_d3_id, 'D317', 'classroom', 40, true, true),
    (wing_d3_id, 'D315', 'classroom', 35, true, true),
    (wing_d3_id, 'D316', 'classroom', 35, true, true),
    (wing_d3_id, 'D325', 'classroom', 40, true, true),
    (wing_d3_id, 'D327', 'classroom', 40, true, true);
    
    -- Study spaces
    INSERT INTO rooms (wing_id, room_number, category, capacity, is_accessible, has_projector) VALUES
    (wing_d3_id, 'D332', 'study_space', 15, true, false),
    (wing_d3_id, 'D330', 'study_space', 15, true, false);

END $$;

-- ==========================================
-- 3. SAMPLE BOOKINGS (Optional - for testing)
-- ==========================================
-- Uncomment these if you want some test data
-- Note: You'll need actual user IDs from auth.users

/*
-- Example: Entire room booking
INSERT INTO bookings (room_id, user_id, title, booking_type, start_time, end_time, status) 
VALUES (
    (SELECT id FROM rooms WHERE room_number = 'D125' LIMIT 1),
    'USER_UUID_HERE',  -- Replace with actual user UUID
    'Project Team Meeting',
    'entire_room',
    '2026-01-15 14:00:00-04',  -- 2 PM AST
    '2026-01-15 16:00:00-04',  -- 4 PM AST
    'active'
);

-- Example: Workstation bookings
INSERT INTO bookings (room_id, user_id, title, booking_type, workstations_booked, start_time, end_time, status) 
VALUES 
(
    (SELECT id FROM rooms WHERE room_number = 'D124' LIMIT 1),
    'USER_UUID_HERE',  -- Replace with actual user UUID
    'Solo Study Session',
    'workstation',
    1,  -- Booking 1 workstation
    '2026-01-15 10:00:00-04',  -- 10 AM AST
    '2026-01-15 12:00:00-04',  -- 12 PM AST
    'active'
),
(
    (SELECT id FROM rooms WHERE room_number = 'D124' LIMIT 1),
    'USER_UUID_HERE',  -- Replace with actual user UUID
    'Group Study',
    'workstation',
    3,  -- Booking 3 workstations
    '2026-01-15 10:00:00-04',  -- 10 AM AST
    '2026-01-15 12:00:00-04',  -- 12 PM AST
    'active'
);
*/

-- ==========================================
-- 4. VERIFICATION QUERIES
-- ==========================================
-- Run these to verify your setup

-- See all rooms with their booking capabilities
-- SELECT room_number, category, capacity, allows_workstation_booking, allows_entire_room_booking 
-- FROM rooms 
-- ORDER BY room_number;

-- Test availability function for a specific room and time
-- SELECT get_available_workstations(
--     (SELECT id FROM rooms WHERE room_number = 'D124' LIMIT 1),
--     '2026-01-15 10:00:00-04',
--     '2026-01-15 12:00:00-04'
-- ) as available_workstations;