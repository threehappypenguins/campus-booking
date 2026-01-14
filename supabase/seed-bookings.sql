-- =============================================
-- SEED DATA: FAKE BOOKINGS (Targeted)
-- =============================================

DO $$
DECLARE
  my_user_id UUID;    -- This will be 'jim@test.com'
  other_user_id UUID; -- This will be 'student@test.com'
  room_one_id UUID;
  room_two_id UUID;
BEGIN

  -- 1. GET IDs BASED ON YOUR SCREENSHOT
  SELECT id INTO my_user_id FROM auth.users WHERE email = 'jim@test.com' LIMIT 1;
  SELECT id INTO other_user_id FROM auth.users WHERE email = 'student@test.com' LIMIT 1;

  -- 2. GET ROOMS
  SELECT id INTO room_one_id FROM rooms LIMIT 1;
  SELECT id INTO room_two_id FROM rooms OFFSET 1 LIMIT 1;

  -- ---------------------------------------------------------
  -- BOOKING A: "student@test.com" (Public Booking)
  -- ---------------------------------------------------------
  INSERT INTO bookings (room_id, user_id, start_time, end_time, title, booking_type)
  VALUES (
    room_one_id,
    other_user_id,
    (CURRENT_DATE + interval '1 day' + time '09:00:00') AT TIME ZONE 'America/Halifax',
    (CURRENT_DATE + interval '1 day' + time '11:00:00') AT TIME ZONE 'America/Halifax',
    'Calculus Study Group', 
    'workstation'
  );

  -- ---------------------------------------------------------
  -- BOOKING B: "student@test.com" (Another Public Booking)
  -- ---------------------------------------------------------
  INSERT INTO bookings (room_id, user_id, start_time, end_time, title, booking_type)
  VALUES (
    room_two_id,
    other_user_id,
    (CURRENT_DATE + interval '1 week' + time '14:00:00') AT TIME ZONE 'America/Halifax',
    (CURRENT_DATE + interval '1 week' + time '16:00:00') AT TIME ZONE 'America/Halifax',
    'VR Workshop',
    'entire_room'
  );

  -- ---------------------------------------------------------
  -- BOOKING C: "jim@test.com" (Your Booking)
  -- ---------------------------------------------------------
  INSERT INTO bookings (room_id, user_id, start_time, end_time, title, booking_type)
  VALUES (
    room_one_id,
    my_user_id,
    (CURRENT_DATE + interval '1 day' + time '13:00:00') AT TIME ZONE 'America/Halifax',
    (CURRENT_DATE + interval '1 day' + time '15:00:00') AT TIME ZONE 'America/Halifax',
    'My Capstone Work',
    'workstation'
  );

END $$;