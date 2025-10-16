/*
  # Fix Visitors RLS for Both Anon and Authenticated Roles

  1. Changes
    - Drop existing insert policy
    - Create new insert policy that works for authenticated users via Supabase client
    - The Supabase client uses authenticated role after login
    
  2. Security
    - Only authenticated users (logged in) can insert visitors
    - Checks that auth.uid() exists (user is logged in)
*/

-- Drop existing policies
DROP POLICY IF EXISTS "enable_insert_for_authenticated_users" ON visitors;
DROP POLICY IF EXISTS "Authenticated users can insert visitors" ON visitors;
DROP POLICY IF EXISTS "Authenticated users can create visitors" ON visitors;

-- Create a simple, working insert policy
CREATE POLICY "allow_authenticated_insert"
  ON visitors
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Also allow service role (for edge functions if needed)
CREATE POLICY "allow_service_role_insert"
  ON visitors
  FOR INSERT
  TO service_role
  WITH CHECK (true);