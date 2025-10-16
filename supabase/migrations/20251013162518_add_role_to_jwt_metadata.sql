/*
  # Add Role Name to JWT Metadata

  ## Purpose
  Store role_name in auth.users.raw_app_meta_data so it's available in auth.jwt()
  This prevents infinite recursion when checking roles in RLS policies.

  ## Changes
  1. Create function to sync role_name to JWT metadata
  2. Create trigger to update metadata when user role changes
  3. Update existing users to have role_name in metadata
*/

-- =====================================================
-- Function to update user's JWT metadata with role name
-- =====================================================

CREATE OR REPLACE FUNCTION public.update_user_jwt_metadata()
RETURNS TRIGGER AS $$
DECLARE
  role_name_val TEXT;
BEGIN
  -- Get the role name
  SELECT r.name INTO role_name_val
  FROM roles r
  WHERE r.id = NEW.role_id;

  -- Update auth.users metadata
  UPDATE auth.users
  SET raw_app_meta_data = 
    COALESCE(raw_app_meta_data, '{}'::jsonb) || 
    jsonb_build_object('role_name', role_name_val)
  WHERE id = NEW.id;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- Trigger to automatically update JWT metadata
-- =====================================================

DROP TRIGGER IF EXISTS trigger_update_user_jwt_metadata ON users;

CREATE TRIGGER trigger_update_user_jwt_metadata
  AFTER INSERT OR UPDATE OF role_id ON users
  FOR EACH ROW
  EXECUTE FUNCTION update_user_jwt_metadata();

-- =====================================================
-- Update existing users to have role_name in metadata
-- =====================================================

DO $$
DECLARE
  user_record RECORD;
  role_name_val TEXT;
BEGIN
  FOR user_record IN 
    SELECT u.id, u.role_id 
    FROM users u
  LOOP
    -- Get role name
    SELECT r.name INTO role_name_val
    FROM roles r
    WHERE r.id = user_record.role_id;

    -- Update auth.users metadata
    UPDATE auth.users
    SET raw_app_meta_data = 
      COALESCE(raw_app_meta_data, '{}'::jsonb) || 
      jsonb_build_object('role_name', role_name_val)
    WHERE id = user_record.id;
  END LOOP;
END $$;
