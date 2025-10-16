/*
  # Recreate Visitors Insert Policy

  1. Changes
    - Drop and recreate INSERT policy for visitors table
    - Ensure policy is permissive and allows all authenticated users
    
  2. Security
    - Any authenticated user can create visitor records
    - This is required for check-in functionality
*/

-- Drop existing insert policy
DROP POLICY IF EXISTS "Authenticated users can insert visitors" ON visitors;
DROP POLICY IF EXISTS "Authenticated users can create visitors" ON visitors;

-- Recreate with explicit permissions
CREATE POLICY "enable_insert_for_authenticated_users"
  ON visitors
  FOR INSERT
  TO authenticated
  WITH CHECK (
    -- Allow insert if user is authenticated
    auth.uid() IS NOT NULL
  );