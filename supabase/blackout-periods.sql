-- =============================================
-- BLACKOUT RULE: 8:00 AM - 8:30 AM
-- =============================================

-- 1. Create the Function
-- This function runs before every booking is saved.
CREATE OR REPLACE FUNCTION check_morning_blackout()
RETURNS TRIGGER AS $$
DECLARE
  -- Variables to hold the local Halifax time
  local_start time;
  local_end time;
BEGIN
  -- Convert the booking's UTC time to Halifax time
  -- Then extract just the "Time of Day" (ignoring the date)
  local_start := (NEW.start_time AT TIME ZONE 'America/Halifax')::time;
  local_end   := (NEW.end_time   AT TIME ZONE 'America/Halifax')::time;

  -- The Logic:
  -- If the booking overlaps with 08:00 - 08:30, REJECT IT.
  -- Meaning: It starts before the blackout ends (8:30) AND ends after the blackout starts (8:00)
  IF (local_start < '08:30:00' AND local_end > '08:00:00') THEN
    RAISE EXCEPTION 'Bookings are disabled between 8:00 AM and 8:30 AM for student arrival.';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 2. Create the Trigger
-- Attach the function to the bookings table
CREATE OR REPLACE TRIGGER enforce_morning_blackout
BEFORE INSERT OR UPDATE ON bookings
FOR EACH ROW
EXECUTE FUNCTION check_morning_blackout();