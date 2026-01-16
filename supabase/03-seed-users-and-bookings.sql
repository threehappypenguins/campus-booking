-- =============================================
-- SEED USERS AND DUMMY BOOKINGS (ENHANCED VERSION)
-- =============================================
-- 
-- Enhancements:
-- - More Saturday (Jan 17) bookings with staggered times
-- - Project room bookings on Saturday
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
    
    d239_id UUID;  -- D239 = project room (entire_room only)
    d125_id UUID;  -- D125 = classroom (can do workstation or entire_room)
    d213_id UUID;  -- D213 = lab (can do workstation or entire_room)
    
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
    
    SELECT id INTO d239_id FROM rooms WHERE room_number = 'D239';  -- Project room
    SELECT id INTO d125_id FROM rooms WHERE room_number = 'D125';  -- Classroom
    SELECT id INTO d213_id FROM rooms WHERE room_number = 'D213';  -- Lab
    
    IF d239_id IS NULL OR d125_id IS NULL OR d213_id IS NULL THEN
        RAISE EXCEPTION 'Required rooms not found. Run 02-seed-data.sql first.';
    END IF;
    
    RAISE NOTICE 'Found rooms';
    
    -- =============================================
    -- 4. CREATE SATURDAY (JAN 17) BOOKINGS - STAGGERED
    -- =============================================
    
    -- Mike: Saturday 08:00-10:00 (D125 classroom - workstation)
    INSERT INTO bookings (room_id, user_id, booking_type, start_time, end_time, status)
    VALUES (
        d125_id, mike_id, 'workstation',
        (saturday_jan_17 + TIME '08:00:00') AT TIME ZONE 'America/Halifax',
        (saturday_jan_17 + TIME '10:00:00') AT TIME ZONE 'America/Halifax',
        'active'
    );
    
    -- Marrick: Saturday 09:00-11:00 (D213 lab - workstation)
    INSERT INTO bookings (room_id, user_id, booking_type, start_time, end_time, status)
    VALUES (
        d213_id, marrick_id, 'workstation',
        (saturday_jan_17 + TIME '09:00:00') AT TIME ZONE 'America/Halifax',
        (saturday_jan_17 + TIME '11:00:00') AT TIME ZONE 'America/Halifax',
        'active'
    );
    
    -- Sarah: Saturday 10:30-12:30 (D239 project room - entire_room)
    INSERT INTO bookings (room_id, user_id, booking_type, start_time, end_time, status)
    VALUES (
        d239_id, sarah_id, 'entire_room',
        (saturday_jan_17 + TIME '10:30:00') AT TIME ZONE 'America/Halifax',
        (saturday_jan_17 + TIME '12:30:00') AT TIME ZONE 'America/Halifax',
        'active'
    );
    
    -- Mike: Saturday 11:30-13:30 (D213 lab - workstation)
    INSERT INTO bookings (room_id, user_id, booking_type, start_time, end_time, status)
    VALUES (
        d213_id, mike_id, 'workstation',
        (saturday_jan_17 + TIME '11:30:00') AT TIME ZONE 'America/Halifax',
        (saturday_jan_17 + TIME '13:30:00') AT TIME ZONE 'America/Halifax',
        'active'
    );
    
    -- Marrick: Saturday 13:00-15:00 (D239 project room - entire_room)
    INSERT INTO bookings (room_id, user_id, booking_type, start_time, end_time, status)
    VALUES (
        d239_id, marrick_id, 'entire_room',
        (saturday_jan_17 + TIME '13:00:00') AT TIME ZONE 'America/Halifax',
        (saturday_jan_17 + TIME '15:00:00') AT TIME ZONE 'America/Halifax',
        'active'
    );
    
    -- Sarah: Saturday 14:00-16:00 (D125 classroom - workstation)
    INSERT INTO bookings (room_id, user_id, booking_type, start_time, end_time, status)
    VALUES (
        d125_id, sarah_id, 'workstation',
        (saturday_jan_17 + TIME '14:00:00') AT TIME ZONE 'America/Halifax',
        (saturday_jan_17 + TIME '16:00:00') AT TIME ZONE 'America/Halifax',
        'active'
    );
    
    -- Mike: Saturday 15:30-17:30 (D239 project room - entire_room)
    INSERT INTO bookings (room_id, user_id, booking_type, start_time, end_time, status)
    VALUES (
        d239_id, mike_id, 'entire_room',
        (saturday_jan_17 + TIME '15:30:00') AT TIME ZONE 'America/Halifax',
        (saturday_jan_17 + TIME '17:30:00') AT TIME ZONE 'America/Halifax',
        'active'
    );
    
    -- Marrick: Saturday 16:30-18:00 (D125 classroom - workstation)
    INSERT INTO bookings (room_id, user_id, booking_type, start_time, end_time, status)
    VALUES (
        d125_id, marrick_id, 'workstation',
        (saturday_jan_17 + TIME '16:30:00') AT TIME ZONE 'America/Halifax',
        (saturday_jan_17 + TIME '18:00:00') AT TIME ZONE 'America/Halifax',
        'active'
    );
    
    -- Sarah: Saturday 18:00-20:00 (D213 lab - entire_room)
    INSERT INTO bookings (room_id, user_id, booking_type, start_time, end_time, status)
    VALUES (
        d213_id, sarah_id, 'entire_room',
        (saturday_jan_17 + TIME '18:00:00') AT TIME ZONE 'America/Halifax',
        (saturday_jan_17 + TIME '20:00:00') AT TIME ZONE 'America/Halifax',
        'active'
    );
    
    -- =============================================
    -- 5. CREATE WEEKDAY BOOKINGS (EVENINGS)
    -- =============================================
    
    -- Mike: Monday 17-19 (D213 lab - entire_room)
    INSERT INTO bookings (room_id, user_id, booking_type, start_time, end_time, status)
    VALUES (
        d213_id, mike_id, 'entire_room',
        (monday_jan_19 + TIME '17:00:00') AT TIME ZONE 'America/Halifax',
        (monday_jan_19 + TIME '19:00:00') AT TIME ZONE 'America/Halifax',
        'active'
    );
    
    -- Sarah: Monday 19-21 (D125 classroom - entire_room)
    INSERT INTO bookings (room_id, user_id, booking_type, start_time, end_time, status)
    VALUES (
        d125_id, sarah_id, 'entire_room',
        (monday_jan_19 + TIME '19:00:00') AT TIME ZONE 'America/Halifax',
        (monday_jan_19 + TIME '21:00:00') AT TIME ZONE 'America/Halifax',
        'active'
    );
    
    -- Marrick: Monday 19-21 (D213 lab - workstation)
    INSERT INTO bookings (room_id, user_id, booking_type, start_time, end_time, status)
    VALUES (
        d213_id, marrick_id, 'workstation',
        (monday_jan_19 + TIME '19:00:00') AT TIME ZONE 'America/Halifax',
        (monday_jan_19 + TIME '21:00:00') AT TIME ZONE 'America/Halifax',
        'active'
    );
    
    -- Mike: Tuesday 18-20 (D125 classroom - workstation)
    INSERT INTO bookings (room_id, user_id, booking_type, start_time, end_time, status)
    VALUES (
        d125_id, mike_id, 'workstation',
        (tuesday_jan_20 + TIME '18:00:00') AT TIME ZONE 'America/Halifax',
        (tuesday_jan_20 + TIME '20:00:00') AT TIME ZONE 'America/Halifax',
        'active'
    );
    
    -- Sarah: Tuesday 17-19 (D213 lab - workstation)
    INSERT INTO bookings (room_id, user_id, booking_type, start_time, end_time, status)
    VALUES (
        d213_id, sarah_id, 'workstation',
        (tuesday_jan_20 + TIME '17:00:00') AT TIME ZONE 'America/Halifax',
        (tuesday_jan_20 + TIME '19:00:00') AT TIME ZONE 'America/Halifax',
        'active'
    );
    
    -- Marrick: Tuesday 19-21 (D239 project room - entire_room)
    INSERT INTO bookings (room_id, user_id, booking_type, start_time, end_time, status)
    VALUES (
        d239_id, marrick_id, 'entire_room',
        (tuesday_jan_20 + TIME '19:00:00') AT TIME ZONE 'America/Halifax',
        (tuesday_jan_20 + TIME '21:00:00') AT TIME ZONE 'America/Halifax',
        'active'
    );
    
    -- Mike: Wednesday 17:30-19:30 (D239 project room - entire_room)
    INSERT INTO bookings (room_id, user_id, booking_type, start_time, end_time, status)
    VALUES (
        d239_id, mike_id, 'entire_room',
        (wednesday_jan_21 + TIME '17:30:00') AT TIME ZONE 'America/Halifax',
        (wednesday_jan_21 + TIME '19:30:00') AT TIME ZONE 'America/Halifax',
        'active'
    );
    
    -- Sarah: Wednesday 19:30-21:30 (D239 project room - entire_room)
    INSERT INTO bookings (room_id, user_id, booking_type, start_time, end_time, status)
    VALUES (
        d239_id, sarah_id, 'entire_room',
        (wednesday_jan_21 + TIME '19:30:00') AT TIME ZONE 'America/Halifax',
        (wednesday_jan_21 + TIME '21:30:00') AT TIME ZONE 'America/Halifax',
        'active'
    );
    
    -- Marrick: Wednesday 17-19 (D125 classroom - entire_room)
    INSERT INTO bookings (room_id, user_id, booking_type, start_time, end_time, status)
    VALUES (
        d125_id, marrick_id, 'entire_room',
        (wednesday_jan_21 + TIME '17:00:00') AT TIME ZONE 'America/Halifax',
        (wednesday_jan_21 + TIME '19:00:00') AT TIME ZONE 'America/Halifax',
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
    b.booking_type
FROM bookings b
JOIN profiles p ON b.user_id = p.id
JOIN rooms r ON b.room_id = r.id
WHERE p.email IN ('mike@nscc.ca', 'sarah@nscc.ca', 'marrick@nscc.ca')
ORDER BY b.start_time, p.full_name;