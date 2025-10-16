/*
  # Fix Visitors Table RLS Policies for Insert

  1. Changes
    - Drop the existing insert policy
    - Create a new, more explicit insert policy for authenticated users
    - Ensure authenticated users can create visitor records without restrictions

  2. Security
    - Authenticated users can insert visitor records
    - This is necessary for check-in functionality
*/

-- Drop existing policy
DROP POLICY IF EXISTS "Authenticated users can create visitors" ON visitors;

-- Create new insert policy that allows authenticated users to insert
CREATE POLICY "Authenticated users can insert visitors"
  ON visitors
  FOR INSERT
  TO authenticated
  WITH CHECK (true);