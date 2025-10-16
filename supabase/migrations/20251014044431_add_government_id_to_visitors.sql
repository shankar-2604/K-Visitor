/*
  # Add Government ID Field to Visitors

  ## Changes
  1. Add `government_id` column to visitors table
     - Stores government ID information (passport, license, etc.)
     - Nullable text field
     - For visitor identification and security purposes

  ## Purpose
  Enable capturing and storing visitor government-issued identification
  during check-in process for enhanced security and verification.
*/

-- Add government_id column to visitors table
ALTER TABLE visitors 
ADD COLUMN IF NOT EXISTS government_id text;

-- Add comment for documentation
COMMENT ON COLUMN visitors.government_id IS 'Government-issued ID number (passport, license, etc.)';
