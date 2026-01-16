-- =============================================
-- SEED DATA - WINGS AND ROOMS
-- D-Wing at NSCC IT Campus
-- =============================================

-- 1. WINGS (Building Structure)
INSERT INTO wings (name, floor) VALUES 
('D-Wing', 1),
('D-Wing', 2),
('D-Wing', 3)
ON CONFLICT (name, floor) DO NOTHING;

-- 2. ROOMS (Complete Room Data)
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

    -- Clear old rooms (in case re-running)
    DELETE FROM rooms WHERE wing_id IN (wing_d1_id, wing_d2_id, wing_d3_id);

    -- ==========================================
    -- FLOOR 1 ROOMS
    -- ==========================================
    
    -- Classrooms
    INSERT INTO rooms (wing_id, room_number, category, workstations, is_accessible, has_projector) VALUES
    (wing_d1_id, 'D125', 'classroom', 40, true, true),
    (wing_d1_id, 'D127', 'classroom', 40, true, true);
    
    -- Lab
    INSERT INTO rooms (wing_id, room_number, category, workstations, is_accessible, has_projector) VALUES
    (wing_d1_id, 'D124', 'lab', 30, true, true);

    -- ==========================================
    -- FLOOR 2 ROOMS
    -- ==========================================
    
    -- Labs
    INSERT INTO rooms (wing_id, room_number, category, workstations, is_accessible, has_projector) VALUES
    (wing_d2_id, 'D209', 'lab', 25, true, false),
    (wing_d2_id, 'D210', 'lab', 25, true, false),
    (wing_d2_id, 'D213', 'lab', 30, true, true);
    
    -- Classrooms
    INSERT INTO rooms (wing_id, room_number, category, workstations, is_accessible, has_projector) VALUES
    (wing_d2_id, 'D212', 'classroom', 35, true, true),
    (wing_d2_id, 'D225', 'classroom', 35, true, true),
    (wing_d2_id, 'D226', 'classroom', 35, true, true),
    (wing_d2_id, 'D227', 'classroom', 35, true, true);
    
    -- Project room
    INSERT INTO rooms (wing_id, room_number, category, is_accessible, has_projector) VALUES
    (wing_d2_id, 'D239', 'project_room', true, false);

    -- ==========================================
    -- FLOOR 3 ROOMS
    -- ==========================================
    
    -- Lab
    INSERT INTO rooms (wing_id, room_number, category, workstations, is_accessible, has_projector) VALUES
    (wing_d3_id, 'D312', 'lab', 30, true, true);
    
    -- Classrooms
    INSERT INTO rooms (wing_id, room_number, category, workstations, is_accessible, has_projector) VALUES
    (wing_d3_id, 'D313', 'classroom', 40, true, true),
    (wing_d3_id, 'D317', 'classroom', 40, true, true),
    (wing_d3_id, 'D315', 'classroom', 35, true, true),
    (wing_d3_id, 'D316', 'classroom', 35, true, true),
    (wing_d3_id, 'D325', 'classroom', 40, true, true),
    (wing_d3_id, 'D327', 'classroom', 40, true, true);
    
    -- Project rooms
    INSERT INTO rooms (wing_id, room_number, category, is_accessible, has_projector) VALUES
    (wing_d3_id, 'D332', 'project_room', true, false),
    (wing_d3_id, 'D330', 'project_room', true, false);

    RAISE NOTICE 'Seeded % wings', (SELECT COUNT(*) FROM wings);
    RAISE NOTICE 'Seeded % rooms', (SELECT COUNT(*) FROM rooms);
END $$;

-- =============================================
-- VERIFICATION
-- =============================================

-- Show all rooms with their capabilities
SELECT 
    w.name || ' Floor ' || w.floor as location,
    r.room_number,
    r.category,
    r.workstations,
    r.allows_workstation_booking as workstation_ok,
    r.allows_entire_room_booking as entire_room_ok,
    r.has_projector
FROM rooms r
JOIN wings w ON r.wing_id = w.id
ORDER BY w.floor, r.room_number;

-- =============================================
-- SUCCESS MESSAGE
-- =============================================

DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE 'Seed data loaded successfully!';
    RAISE NOTICE 'Next step: Run 03-seed-users-and-bookings.sql';
    RAISE NOTICE '';
    RAISE NOTICE 'IMPORTANT: You must create the users in Supabase Auth first:';
    RAISE NOTICE '   1. student@nscc.ca (Mike C)';
    RAISE NOTICE '   2. alice@nscc.ca (Alice Johnson)';
    RAISE NOTICE '   3. bob@nscc.ca (Bob Smith)';
    RAISE NOTICE '';
END $$;