-- =============================================
-- SEED USERS AND DUMMY BOOKINGS (ENHANCED VERSION)
-- =============================================
-- 
-- Enhancements:
-- - More Saturday (Jan 17) bookings with staggered times
-- - Uses variety of rooms across all floors
-- - Avoids class schedule conflicts
-- - Better time distribution throughout the day
-- =============================================

-- Delete existing bookings for test users (makes script idempotent)
DELETE FROM bookings 
WHERE user_id IN (
    SELECT id FROM auth.users 
    WHERE email IN ('mike@nscc.ca', 'sarah@nscc.ca', 'marrick@nscc.ca')
);

DO $$
DECLARE
    mike_id UUID;
    sarah_id UUID;
    marrick_id UUID;
    
    -- Floor 1 rooms
    d124_id UUID;
    d125_id UUID;
    d126_id UUID;
    d127_id UUID;
    
    -- Floor 2 rooms
    d209_id UUID;
    d210_id UUID;
    d211_id UUID;
    d212_id UUID;
    d213_id UUID;
    d225_id UUID;
    d227_id UUID;
    d239_id UUID;
    
    -- Floor 3 rooms
    d312_id UUID;
    d313_id UUID;
    d315_id UUID;
    d316_id UUID;
    d317_id UUID;
    d325_id UUID;
    d327_id UUID;
    d330_id UUID;
    d332_id UUID;
    
    saturday_jan_17 DATE := '2026-01-17';
    monday_jan_19 DATE := '2026-01-19';
    tuesday_jan_20 DATE := '2026-01-20';
    wednesday_jan_21 DATE := '2026-01-21';
BEGIN
    -- =============================================
    -- 1. GET USER IDs
    -- =============================================
    
    SELECT id INTO mike_id FROM auth.users WHERE email = 'mike@nscc.ca';
    SELECT id INTO sarah_id FROM auth.users WHERE email = 'sarah@nscc.ca';
    SELECT id INTO marrick_id FROM auth.users WHERE email = 'marrick@nscc.ca';
    
    IF mike_id IS NULL THEN
        RAISE EXCEPTION 'User mike@nscc.ca not found. Create in Supabase Auth first.';
    END IF;
    IF sarah_id IS NULL THEN
        RAISE EXCEPTION 'User sarah@nscc.ca not found. Create in Supabase Auth first.';
    END IF;
    IF marrick_id IS NULL THEN
        RAISE EXCEPTION 'User marrick@nscc.ca not found. Create in Supabase Auth first.';
    END IF;
    
    RAISE NOTICE 'Found all 3 users';
    
    -- =============================================
    -- 2. UPDATE AUTH METADATA AND PROFILES
    -- =============================================
    
    UPDATE auth.users SET raw_user_meta_data = jsonb_set(
        COALESCE(raw_user_meta_data, '{}'::jsonb), '{full_name}', '"Mike C"'::jsonb
    ) WHERE id = mike_id;
    
    INSERT INTO profiles (id, email, full_name, is_staff)
    VALUES (mike_id, 'mike@nscc.ca', 'Mike C', false)
    ON CONFLICT (id) DO UPDATE SET email = 'mike@nscc.ca', full_name = 'Mike C', is_staff = false;
    
    UPDATE auth.users SET raw_user_meta_data = jsonb_set(
        COALESCE(raw_user_meta_data, '{}'::jsonb), '{full_name}', '"Sarah Poulin"'::jsonb
    ) WHERE id = sarah_id;
    
    INSERT INTO profiles (id, email, full_name, is_staff)
    VALUES (sarah_id, 'sarah@nscc.ca', 'Sarah Poulin', false)
    ON CONFLICT (id) DO UPDATE SET email = 'sarah@nscc.ca', full_name = 'Sarah Poulin', is_staff = false;
    
    UPDATE auth.users SET raw_user_meta_data = jsonb_set(
        COALESCE(raw_user_meta_data, '{}'::jsonb), '{full_name}', '"Marrick Mackay"'::jsonb
    ) WHERE id = marrick_id;
    
    INSERT INTO profiles (id, email, full_name, is_staff)
    VALUES (marrick_id, 'marrick@nscc.ca', 'Marrick Mackay', false)
    ON CONFLICT (id) DO UPDATE SET email = 'marrick@nscc.ca', full_name = 'Marrick Mackay', is_staff = false;
    
    RAISE NOTICE 'Updated profiles';
    
    -- =============================================
    -- 3. GET ROOM IDs
    -- =============================================
    
    -- Floor 1
    SELECT id INTO d124_id FROM rooms WHERE room_number = 'D124';
    SELECT id INTO d125_id FROM rooms WHERE room_number = 'D125';
    SELECT id INTO d126_id FROM rooms WHERE room_number = 'D126';
    SELECT id INTO d127_id FROM rooms WHERE room_number = 'D127';
    
    -- Floor 2
    SELECT id INTO d209_id FROM rooms WHERE room_number = 'D209';
    SELECT id INTO d210_id FROM rooms WHERE room_number = 'D210';
    SELECT id INTO d211_id FROM rooms WHERE room_number = 'D211';
    SELECT id INTO d212_id FROM rooms WHERE room_number = 'D212';
    SELECT id INTO d213_id FROM rooms WHERE room_number = 'D213';
    SELECT id INTO d225_id FROM rooms WHERE room_number = 'D225';
    SELECT id INTO d227_id FROM rooms WHERE room_number = 'D227';
    SELECT id INTO d239_id FROM rooms WHERE room_number = 'D239';
    
    -- Floor 3
    SELECT id INTO d312_id FROM rooms WHERE room_number = 'D312';
    SELECT id INTO d313_id FROM rooms WHERE room_number = 'D313';
    SELECT id INTO d315_id FROM rooms WHERE room_number = 'D315';
    SELECT id INTO d316_id FROM rooms WHERE room_number = 'D316';
    SELECT id INTO d317_id FROM rooms WHERE room_number = 'D317';
    SELECT id INTO d325_id FROM rooms WHERE room_number = 'D325';
    SELECT id INTO d327_id FROM rooms WHERE room_number = 'D327';
    SELECT id INTO d330_id FROM rooms WHERE room_number = 'D330';
    SELECT id INTO d332_id FROM rooms WHERE room_number = 'D332';
    
    RAISE NOTICE 'Found rooms';
    
    -- =============================================
    -- 4. CREATE SATURDAY (JAN 17) BOOKINGS
    -- Saturday hours: 08:00-16:00
    -- No classes on Saturday, so more flexibility
    -- =============================================
    
    -- Mike: Saturday 08:00-10:00 (D124 classroom - workstation)
    INSERT INTO bookings (room_id, user_id, booking_type, start_time, end_time, status)
    VALUES (
        d124_id, mike_id, 'workstation',
        (saturday_jan_17 + TIME '08:00:00') AT TIME ZONE 'America/Halifax',
        (saturday_jan_17 + TIME '10:00:00') AT TIME ZONE 'America/Halifax',
        'active'
    );
    
    -- Sarah: Saturday 08:30-10:30 (D209 lab - workstation)
    INSERT INTO bookings (room_id, user_id, booking_type, start_time, end_time, status)
    VALUES (
        d209_id, sarah_id, 'workstation',
        (saturday_jan_17 + TIME '08:30:00') AT TIME ZONE 'America/Halifax',
        (saturday_jan_17 + TIME '10:30:00') AT TIME ZONE 'America/Halifax',
        'active'
    );
    
    -- Marrick: Saturday 09:00-11:00 (D312 lab - workstation)
    INSERT INTO bookings (room_id, user_id, booking_type, start_time, end_time, status)
    VALUES (
        d312_id, marrick_id, 'workstation',
        (saturday_jan_17 + TIME '09:00:00') AT TIME ZONE 'America/Halifax',
        (saturday_jan_17 + TIME '11:00:00') AT TIME ZONE 'America/Halifax',
        'active'
    );
    
    -- Mike: Saturday 10:30-12:30 (D330 project room - entire_room)
    INSERT INTO bookings (room_id, user_id, booking_type, start_time, end_time, status)
    VALUES (
        d330_id, mike_id, 'entire_room',
        (saturday_jan_17 + TIME '10:30:00') AT TIME ZONE 'America/Halifax',
        (saturday_jan_17 + TIME '12:30:00') AT TIME ZONE 'America/Halifax',
        'active'
    );
    
    -- Sarah: Saturday 11:00-13:00 (D315 lab - workstation)
    INSERT INTO bookings (room_id, user_id, booking_type, start_time, end_time, status)
    VALUES (
        d315_id, sarah_id, 'workstation',
        (saturday_jan_17 + TIME '11:00:00') AT TIME ZONE 'America/Halifax',
        (saturday_jan_17 + TIME '13:00:00') AT TIME ZONE 'America/Halifax',
        'active'
    );
    
    -- Marrick: Saturday 11:30-13:30 (D127 classroom - workstation)
    INSERT INTO bookings (room_id, user_id, booking_type, start_time, end_time, status)
    VALUES (
        d127_id, marrick_id, 'workstation',
        (saturday_jan_17 + TIME '11:30:00') AT TIME ZONE 'America/Halifax',
        (saturday_jan_17 + TIME '13:30:00') AT TIME ZONE 'America/Halifax',
        'active'
    );
    
    -- Mike: Saturday 13:00-15:00 (D317 lab - entire_room)
    INSERT INTO bookings (room_id, user_id, booking_type, start_time, end_time, status)
    VALUES (
        d317_id, mike_id, 'entire_room',
        (saturday_jan_17 + TIME '13:00:00') AT TIME ZONE 'America/Halifax',
        (saturday_jan_17 + TIME '15:00:00') AT TIME ZONE 'America/Halifax',
        'active'
    );
    
    -- Sarah: Saturday 13:30-15:30 (D332 project room - entire_room)
    INSERT INTO bookings (room_id, user_id, booking_type, start_time, end_time, status)
    VALUES (
        d332_id, sarah_id, 'entire_room',
        (saturday_jan_17 + TIME '13:30:00') AT TIME ZONE 'America/Halifax',
        (saturday_jan_17 + TIME '15:30:00') AT TIME ZONE 'America/Halifax',
        'active'
    );
    
    -- Marrick: Saturday 14:00-16:00 (D225 classroom - entire_room)
    INSERT INTO bookings (room_id, user_id, booking_type, start_time, end_time, status)
    VALUES (
        d225_id, marrick_id, 'entire_room',
        (saturday_jan_17 + TIME '14:00:00') AT TIME ZONE 'America/Halifax',
        (saturday_jan_17 + TIME '16:00:00') AT TIME ZONE 'America/Halifax',
        'active'
    );
    
    -- =============================================
    -- 5. CREATE WEEKDAY BOOKINGS (EVENINGS ONLY)
    -- Weekday hours: 06:00-21:30
    -- Evening bookings start at 17:00 or later to avoid classes
    -- =============================================
    
    -- MONDAY JAN 19 - Evening bookings
    -- Mike: Monday 17:00-19:00 (D126 classroom - workstation)
    INSERT INTO bookings (room_id, user_id, booking_type, start_time, end_time, status)
    VALUES (
        d126_id, mike_id, 'workstation',
        (monday_jan_19 + TIME '17:00:00') AT TIME ZONE 'America/Halifax',
        (monday_jan_19 + TIME '19:00:00') AT TIME ZONE 'America/Halifax',
        'active'
    );
    
    -- Sarah: Monday 17:30-19:30 (D210 lab - workstation)
    INSERT INTO bookings (room_id, user_id, booking_type, start_time, end_time, status)
    VALUES (
        d210_id, sarah_id, 'workstation',
        (monday_jan_19 + TIME '17:30:00') AT TIME ZONE 'America/Halifax',
        (monday_jan_19 + TIME '19:30:00') AT TIME ZONE 'America/Halifax',
        'active'
    );
    
    -- Marrick: Monday 19:00-21:00 (D313 lab - entire_room)
    INSERT INTO bookings (room_id, user_id, booking_type, start_time, end_time, status)
    VALUES (
        d313_id, marrick_id, 'entire_room',
        (monday_jan_19 + TIME '19:00:00') AT TIME ZONE 'America/Halifax',
        (monday_jan_19 + TIME '21:00:00') AT TIME ZONE 'America/Halifax',
        'active'
    );
    
    -- TUESDAY JAN 20 - Evening bookings
    -- Mike: Tuesday 17:00-19:00 (D211 classroom - workstation)
    INSERT INTO bookings (room_id, user_id, booking_type, start_time, end_time, status)
    VALUES (
        d211_id, mike_id, 'workstation',
        (tuesday_jan_20 + TIME '17:00:00') AT TIME ZONE 'America/Halifax',
        (tuesday_jan_20 + TIME '19:00:00') AT TIME ZONE 'America/Halifax',
        'active'
    );
    
    -- Sarah: Tuesday 18:00-20:00 (D316 lab - workstation)
    INSERT INTO bookings (room_id, user_id, booking_type, start_time, end_time, status)
    VALUES (
        d316_id, sarah_id, 'workstation',
        (tuesday_jan_20 + TIME '18:00:00') AT TIME ZONE 'America/Halifax',
        (tuesday_jan_20 + TIME '20:00:00') AT TIME ZONE 'America/Halifax',
        'active'
    );
    
    -- Marrick: Tuesday 19:00-21:00 (D239 project room - entire_room)
    INSERT INTO bookings (room_id, user_id, booking_type, start_time, end_time, status)
    VALUES (
        d239_id, marrick_id, 'entire_room',
        (tuesday_jan_20 + TIME '19:00:00') AT TIME ZONE 'America/Halifax',
        (tuesday_jan_20 + TIME '21:00:00') AT TIME ZONE 'America/Halifax',
        'active'
    );
    
    -- WEDNESDAY JAN 21 - Evening bookings
    -- Mike: Wednesday 17:00-19:00 (D327 classroom - entire_room)
    INSERT INTO bookings (room_id, user_id, booking_type, start_time, end_time, status)
    VALUES (
        d327_id, mike_id, 'entire_room',
        (wednesday_jan_21 + TIME '17:00:00') AT TIME ZONE 'America/Halifax',
        (wednesday_jan_21 + TIME '19:00:00') AT TIME ZONE 'America/Halifax',
        'active'
    );
    
    -- Sarah: Wednesday 18:00-20:00 (D325 classroom - entire_room)
    INSERT INTO bookings (room_id, user_id, booking_type, start_time, end_time, status)
    VALUES (
        d325_id, sarah_id, 'entire_room',
        (wednesday_jan_21 + TIME '18:00:00') AT TIME ZONE 'America/Halifax',
        (wednesday_jan_21 + TIME '20:00:00') AT TIME ZONE 'America/Halifax',
        'active'
    );
    
    -- Marrick: Wednesday 19:30-21:30 (D212 lab - workstation)
    INSERT INTO bookings (room_id, user_id, booking_type, start_time, end_time, status)
    VALUES (
        d212_id, marrick_id, 'workstation',
        (wednesday_jan_21 + TIME '19:30:00') AT TIME ZONE 'America/Halifax',
        (wednesday_jan_21 + TIME '21:30:00') AT TIME ZONE 'America/Halifax',
        'active'
    );
    
    RAISE NOTICE 'Created 18 bookings (9 on Saturday Jan 17, 9 on weekdays)';
    RAISE NOTICE '';
    RAISE NOTICE 'Setup complete!';
    RAISE NOTICE 'Login: mike@nscc.ca';
    RAISE NOTICE 'Total bookings: %', (SELECT COUNT(*) FROM bookings);
    
END $$;

-- Verification
SELECT 
    p.full_name,
    r.room_number,
    TO_CHAR(b.start_time AT TIME ZONE 'America/Halifax', 'Dy Mon DD') as date,
    TO_CHAR(b.start_time AT TIME ZONE 'America/Halifax', 'HH12:MI AM') || ' - ' ||
    TO_CHAR(b.end_time AT TIME ZONE 'America/Halifax', 'HH12:MI AM') as time,
    b.booking_type,
    r.category as room_type
FROM bookings b
JOIN profiles p ON b.user_id = p.id
JOIN rooms r ON b.room_id = r.id
WHERE p.email IN ('mike@nscc.ca', 'sarah@nscc.ca', 'marrick@nscc.ca')
ORDER BY b.start_time, p.full_name;