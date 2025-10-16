/*
  # Fix Infinite Recursion in Users Table RLS Policies

  ## Problem
  The users table policies were querying the users table itself, causing infinite recursion:
  - "Super admins can view all users" policy queries users table
  - "Staff can view users in their scope" policy queries users table
  
  ## Solution
  Use auth.jwt() to access role information stored in app_metadata instead of querying users table.
  This requires storing role_name in the user's JWT token metadata.
  
  ## Changes
  1. Drop problematic policies on users table
  2. Create new policies using auth.jwt() for role checking
  3. For non-super-admin users, allow viewing own profile only
*/

-- =====================================================
-- Drop problematic policies that cause recursion
-- =====================================================

DROP POLICY IF EXISTS "Super admins can view all users" ON users;
DROP POLICY IF EXISTS "Staff can view users in their scope" ON users;

-- =====================================================
-- Create safe policies using auth metadata
-- =====================================================

-- Super admins can view all users (using app_metadata)
CREATE POLICY "Super admins can view all users via metadata"
  ON users
  FOR SELECT
  TO authenticated
  USING (
    (auth.jwt() -> 'app_metadata' ->> 'role_name') = 'super_admin'
  );

-- Super admins can insert users
CREATE POLICY "Super admins can insert users"
  ON users
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (auth.jwt() -> 'app_metadata' ->> 'role_name') = 'super_admin'
  );

-- Super admins can update users
CREATE POLICY "Super admins can update users"
  ON users
  FOR UPDATE
  TO authenticated
  USING (
    (auth.jwt() -> 'app_metadata' ->> 'role_name') = 'super_admin'
  )
  WITH CHECK (
    (auth.jwt() -> 'app_metadata' ->> 'role_name') = 'super_admin'
  );

-- Super admins can delete users
CREATE POLICY "Super admins can delete users"
  ON users
  FOR DELETE
  TO authenticated
  USING (
    (auth.jwt() -> 'app_metadata' ->> 'role_name') = 'super_admin'
  );

-- =====================================================
-- Fix other table policies to not query users table
-- =====================================================

-- Fix campuses policies
DROP POLICY IF EXISTS "Super admins can manage all campuses" ON campuses;

CREATE POLICY "Super admins can manage all campuses"
  ON campuses
  FOR ALL
  TO authenticated
  USING (
    (auth.jwt() -> 'app_metadata' ->> 'role_name') = 'super_admin'
  )
  WITH CHECK (
    (auth.jwt() -> 'app_metadata' ->> 'role_name') = 'super_admin'
  );

-- Fix buildings policies
DROP POLICY IF EXISTS "Super admins can manage all buildings" ON buildings;

CREATE POLICY "Super admins can manage all buildings"
  ON buildings
  FOR ALL
  TO authenticated
  USING (
    (auth.jwt() -> 'app_metadata' ->> 'role_name') = 'super_admin'
  )
  WITH CHECK (
    (auth.jwt() -> 'app_metadata' ->> 'role_name') = 'super_admin'
  );

-- Fix tenants policies
DROP POLICY IF EXISTS "Super admins can manage all tenants" ON tenants;

CREATE POLICY "Super admins can manage all tenants"
  ON tenants
  FOR ALL
  TO authenticated
  USING (
    (auth.jwt() -> 'app_metadata' ->> 'role_name') = 'super_admin'
  )
  WITH CHECK (
    (auth.jwt() -> 'app_metadata' ->> 'role_name') = 'super_admin'
  );

-- Fix roles policies
DROP POLICY IF EXISTS "Super admins can view roles" ON roles;

CREATE POLICY "Super admins can view roles"
  ON roles
  FOR SELECT
  TO authenticated
  USING (
    (auth.jwt() -> 'app_metadata' ->> 'role_name') = 'super_admin'
  );
