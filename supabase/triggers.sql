-- =============================================
-- AUTOMATION TRIGGERS
-- "The Bridge Between Auth and Public"
-- =============================================
 
-- 1. THE FUNCTION
-- This is the logic that runs automatically.
-- It grabs the data from the new user (NEW.id, NEW.email) 
-- and copies it into our 'profiles' table.
 
CREATE OR REPLACE FUNCTION public.handle_new_user() 
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (
    NEW.id, 
    NEW.email, 
    -- We extract the name from the 'metadata' sent by the frontend (optional but pro)
    NEW.raw_user_meta_data->>'full_name' 
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
-- NOTE: 'SECURITY DEFINER' means this function runs with Admin privileges,
-- which is required to bypass RLS during the signup process.
 
-- 2. THE TRIGGER
-- This is the "Listener". It waits for an INSERT on auth.users
-- and then fires the function above.
 
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
 
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();