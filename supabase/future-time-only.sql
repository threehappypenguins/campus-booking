-- =============================================
-- RULE: NO BOOKINGS IN THE PAST
-- =============================================

-- 1. Create the Function
CREATE OR REPLACE FUNCTION check_future_booking()
RETURNS TRIGGER AS $$
BEGIN
  -- Check if the booking tries to start in the past
  -- We add a tiny 1-minute buffer (interval '1 minute') to account for 
  -- slight server latency or slow clicks.
  IF NEW.start_time < (NOW() - interval '1 minute') THEN
    RAISE EXCEPTION 'You cannot create a booking in the past.';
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