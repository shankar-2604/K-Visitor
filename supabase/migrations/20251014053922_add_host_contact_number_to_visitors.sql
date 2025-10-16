/*
  # Add Host Contact Number to Visitors

  ## Purpose
  Add a field to store the host's contact mobile number for each visitor.

  ## Changes
  1. New Columns
    - `visitors.host_contact_number` (text, nullable)
      - Stores the mobile number of the host employee
      - Will include country code prefix

  ## Notes
  - Field is nullable to maintain backward compatibility
  - Can be updated during check-in process
*/

-- Add host contact number column to visitors table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'visitors' AND column_name = 'host_contact_number'
  ) THEN
    ALTER TABLE visitors ADD COLUMN host_contact_number text;
  END IF;
END $$;

-- Add comment for documentation
COMMENT ON COLUMN visitors.host_contact_number IS 
'Mobile contact number of the host employee including country code';
