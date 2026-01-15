-- =============================================
-- RULE: NO BOOKINGS IN THE PAST
-- =============================================

-- 1. Create the Function
CREATE OR REPLACE FUNCTION check_future_booking()
RETURNS TRIGGER AS $$
DECLARE
  current_time TIMESTAMPTZ;
  rounded_time TIMESTAMPTZ;
  current_minutes INTEGER;
  rounded_minutes INTEGER;
BEGIN
  -- Allow booking if start time is within the current 30-minute block
  -- This allows booking a block that has already started (e.g., at 11:05, can book 11:00-12:00)
  current_time := NOW();
  current_minutes := EXTRACT(MINUTE FROM current_time)::INTEGER;
  rounded_minutes := (current_minutes / 30) * 30; -- Round down to nearest 30 minutes
  
  -- Create rounded time by setting minutes to rounded value and seconds/milliseconds to 0
  rounded_time := date_trunc('hour', current_time) + (rounded_minutes || ' minutes')::INTERVAL;
  
  -- Allow booking if start time is at or after the current 30-minute block
  IF NEW.start_time < rounded_time THEN
    RAISE EXCEPTION 'You cannot create a booking in the past. Please select a current or future time slot.';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 2. Create the Trigger
-- Only run this on INSERT. (Allowing Updates to past bookings is sometimes needed for records)
CREATE OR REPLACE TRIGGER enforce_future_booking
BEFORE INSERT ON bookings
FOR EACH ROW
EXECUTE FUNCTION check_future_booking();