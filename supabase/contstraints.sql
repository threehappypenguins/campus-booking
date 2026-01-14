-- =============================================
-- DATABASE CONSTRAINTS
-- =============================================

-- 1. Install extension for Timezone Range math
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- 2. Prevent Overlapping Bookings
-- Uses '&&' operator to check if time ranges collide
ALTER TABLE bookings
ADD CONSTRAINT no_overlap
EXCLUDE USING gist (
  room_id WITH =,
  tstzrange(start_time, end_time) WITH &&
);