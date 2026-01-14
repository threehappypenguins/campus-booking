-- =============================================
-- SEED DATA (D-Wing Hackathon Edition)
-- =============================================

-- 1. WINGS (The Physical Structure)
-- We use "ON CONFLICT DO NOTHING" so you can re-run this script without errors.
INSERT INTO wings (name, floor) VALUES 
('D-Wing', 1),
('D-Wing', 2),
('D-Wing', 3)
ON CONFLICT (name, floor) DO NOTHING;

-- 2. ROOMS (The Map Data)
-- We use a "DO block" to automatically find the Wing IDs. 
-- This is a "Technical Competency" pro-move (no hardcoded IDs).

DO $$
DECLARE
    -- Variables to hold the IDs of the wings we just created
    wing_d1_id INT;
    wing_d2_id INT;
    wing_d3_id INT;
BEGIN
    -- A. Fetch the IDs from the database
    SELECT id INTO wing_d1_id FROM wings WHERE name = 'D-Wing' AND floor = 1;
    SELECT id INTO wing_d2_id FROM wings WHERE name = 'D-Wing' AND floor = 2;
    SELECT id INTO wing_d3_id FROM wings WHERE name = 'D-Wing' AND floor = 3;

    -- B. Clear old rooms for these wings to avoid duplicates (Clean Slate)
    DELETE FROM rooms WHERE wing_id IN (wing_d1_id, wing_d2_id, wing_d3_id);

    -- C. INSERT FLOOR 1 ROOMS
    -- D125, D127 (ITDA-W1 Classrooms)
    -- D124 (ITDA-W2 Lab)
    INSERT INTO rooms (wing_id, room_number, category, capacity, is_accessible, has_projector) VALUES
    (wing_d1_id, 'D125', 'classroom', 40, true, true),
    (wing_d1_id, 'D127', 'classroom', 40, true, true),
    (wing_d1_id, 'D124', 'lab', 30, true, true);

    -- D. INSERT FLOOR 2 ROOMS
    -- D209, D210 (Hardware Labs)
    -- D213 (ITDB Lab)
    -- D212, D225, D226, D227 (Classrooms)
    INSERT INTO rooms (wing_id, room_number, category, capacity, is_accessible, has_projector) VALUES
    (wing_d2_id, 'D209', 'lab', 25, true, false), -- Hardware labs often lack projectors
    (wing_d2_id, 'D210', 'lab', 25, true, false),
    (wing_d2_id, 'D213', 'lab', 30, true, true),
    (wing_d2_id, 'D212', 'classroom', 35, true, true),
    (wing_d2_id, 'D225', 'classroom', 35, true, true),
    (wing_d2_id, 'D226', 'classroom', 35, true, true),
    (wing_d2_id, 'D227', 'classroom', 35, true, true),
    (wing_d2_id, 'D239', 'study_space', NULL, true, false);

    -- E. INSERT FLOOR 3 ROOMS
    -- D312 (ITDB Lab)
    -- D313, D317 (CYBR Classrooms)
    -- D315, D316 (ITSM Classrooms)
    -- D325 (BZIA), D327 (ITAI)
    INSERT INTO rooms (wing_id, room_number, category, capacity, is_accessible, has_projector) VALUES
    (wing_d3_id, 'D312', 'lab', 30, true, true),
    (wing_d3_id, 'D313', 'classroom', 40, true, true),
    (wing_d3_id, 'D317', 'classroom', 40, true, true),
    (wing_d3_id, 'D315', 'classroom', 35, true, true),
    (wing_d3_id, 'D316', 'classroom', 35, true, true),
    (wing_d3_id, 'D325', 'classroom', 40, true, true),
    (wing_d3_id, 'D327', 'classroom', 40, true, true),
    (wing_d3_id, 'D332', 'study_space', NULL, true, false),
    (wing_d3_id, 'D330', 'study_space', NULL, true, false);

END $$;