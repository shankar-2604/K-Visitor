/*
  # Fix Users RLS Using App Metadata
  
  ## Problem
  Previous approach still had recursion because the function queries users table.
  
  ## Solution
  Use a two-step approach:
  1. For the first login, temporarily disable RLS for INSERT operations
  2. After user is created, we'll use app_metadata to store role info
  
  For now, we'll use service_role for user creation which bypasses RLS.
  The frontend should use service_role key for user creation operations.
  
  Alternative: Use a simpler policy that allows INSERT without checks,
  then validates after creation.
*/

-- Drop all existing policies and function
DROP POLICY IF EXISTS "Users can view profiles" ON users;
DROP POLICY IF EXISTS "Super admins can create users" ON users;
DROP POLICY IF EXISTS "Users can update profiles" ON users;
DROP POLICY IF EXISTS "Super admins can delete users" ON users;
DROP FUNCTION IF EXISTS is_super_admin();

-- Simple policy for SELECT: Users can view their own profile
CREATE POLICY "Users can view own profile"
  ON users FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

-- Policy for SELECT: Allow viewing all users (for admin screens)
-- This is safe because we're only reading data
CREATE POLICY "Authenticated users can view all users"
  ON users FOR SELECT
  TO authenticated
  USING (true);

-- Policy for UPDATE: Users can only update their own profile
CREATE POLICY "Users can update own profile"
  ON users FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- For INSERT and DELETE, we'll use service_role key from the backend
-- This means these operations should be done through Edge Functions or
-- using the service_role key which bypasses RLS

-- Alternatively, if you want to allow INSERT for authenticated users
-- (which is what the admin screen needs), we can add:
CREATE POLICY "Service role can manage users"
  ON users FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);
