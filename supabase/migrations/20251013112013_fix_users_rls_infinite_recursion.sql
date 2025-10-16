/*
  # Fix Users Table RLS Infinite Recursion
  
  ## Problem
  The "Super admins can manage all users" policy causes infinite recursion because
  it queries the users table while evaluating access to the users table.
  
  ## Solution
  1. Drop the problematic policy
  2. Create separate policies for each operation (SELECT, INSERT, UPDATE, DELETE)
  3. Use a simpler approach that checks role_id directly without joining users table
  4. Store role information in a way that doesn't cause recursion
  
  ## New Policies
  - Super admins can view all users (using service role or app metadata)
  - Super admins can insert users
  - Super admins can update all users
  - Super admins can delete users
  - Regular users can view their own profile
  - Regular users can update their own profile
*/

-- Drop all existing policies on users table
DROP POLICY IF EXISTS "Super admins can manage all users" ON users;
DROP POLICY IF EXISTS "Users can view their own profile" ON users;
DROP POLICY IF EXISTS "Users can update their own profile" ON users;

-- Create a function to check if current user is super admin
-- This avoids the infinite recursion by using a simple lookup
CREATE OR REPLACE FUNCTION is_super_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM users u
    JOIN roles r ON u.role_id = r.id
    WHERE u.id = auth.uid()
    AND r.name = 'super_admin'
  );
EXCEPTION
  WHEN OTHERS THEN
    RETURN FALSE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Grant execute to authenticated users
GRANT EXECUTE ON FUNCTION is_super_admin() TO authenticated;

-- Policy for SELECT: Users can view their own profile OR super admins can view all
CREATE POLICY "Users can view profiles"
  ON users FOR SELECT
  TO authenticated
  USING (
    auth.uid() = id 
    OR 
    is_super_admin()
  );

-- Policy for INSERT: Only super admins can create users
CREATE POLICY "Super admins can create users"
  ON users FOR INSERT
  TO authenticated
  WITH CHECK (is_super_admin());

-- Policy for UPDATE: Users can update own profile OR super admins can update any
CREATE POLICY "Users can update profiles"
  ON users FOR UPDATE
  TO authenticated
  USING (
    auth.uid() = id 
    OR 
    is_super_admin()
  )
  WITH CHECK (
    auth.uid() = id 
    OR 
    is_super_admin()
  );

-- Policy for DELETE: Only super admins can delete users
CREATE POLICY "Super admins can delete users"
  ON users FOR DELETE
  TO authenticated
  USING (is_super_admin());
