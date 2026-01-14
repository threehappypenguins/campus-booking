-- =============================================
-- ROW LEVEL SECURITY (RLS) FOR BOOKINGS
-- =============================================

-- 1. ENABLE SECURITY
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;

-- 2. CLEANUP (The Fix)
-- Remove old policies so we don't get "Already Exists" errors
DROP POLICY IF EXISTS "Authenticated users can view all bookings" ON bookings;
DROP POLICY IF EXISTS "Users can create their own bookings" ON bookings;
DROP POLICY IF EXISTS "Users can delete their own bookings" ON bookings;
DROP POLICY IF EXISTS "Users can update their own bookings" ON bookings;

-- 3. VIEWING POLICY (Public/Authenticated)
CREATE POLICY "Authenticated users can view all bookings"
ON bookings FOR SELECT
TO authenticated
USING (true);

-- 4. CREATING POLICY (Insert)
CREATE POLICY "Users can create their own bookings"
ON bookings FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- 5. DELETING POLICY (Delete)
CREATE POLICY "Users can delete their own bookings"
ON bookings FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

-- 6. UPDATING POLICY (Update)
CREATE POLICY "Users can update their own bookings"
ON bookings FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);