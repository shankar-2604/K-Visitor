/*
  # Add Photo Column to Visitors Table

  1. Changes
    - Add photo_url column to visitors table to store visitor photos
    
  2. Notes
    - Photo will be stored as a URL (either base64 data URL or file URL)
    - Column is nullable as photos are optional
*/

-- Add photo_url column to visitors table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'visitors' AND column_name = 'photo_url'
  ) THEN
    ALTER TABLE visitors ADD COLUMN photo_url text;
  END IF;
END $$;