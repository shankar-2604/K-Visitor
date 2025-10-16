/*
  # Helper Function to Link Auth Users to Profiles
  
  ## Overview
  Creates a function to easily link Supabase Auth users to the users table.
  
  ## Usage
  After creating a user in Supabase Auth Dashboard, run:
  
  SELECT link_auth_user_to_profile(
    'auth-user-uuid',
    'admin@kvisitor.com',
    'System Administrator',
    '555-0000',
    'super_admin'
  );
*/

-- Create function to link auth user to profile
CREATE OR REPLACE FUNCTION link_auth_user_to_profile(
  user_id uuid,
  user_email text,
  user_full_name text,
  user_phone text DEFAULT NULL,
  role_name text DEFAULT 'security_staff',
  user_tenant_id uuid DEFAULT NULL,
  user_assigned_campus_ids uuid[] DEFAULT NULL,
  user_assigned_building_ids uuid[] DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  role_uuid uuid;
BEGIN
  -- Get role ID
  SELECT id INTO role_uuid FROM roles WHERE name = role_name;
  
  IF role_uuid IS NULL THEN
    RAISE EXCEPTION 'Role % not found', role_name;
  END IF;
  
  -- Insert user profile
  INSERT INTO users (
    id,
    email,
    full_name,
    phone,
    role_id,
    tenant_id,
    assigned_campus_ids,
    assigned_building_ids,
    active
  ) VALUES (
    user_id,
    user_email,
    user_full_name,
    user_phone,
    role_uuid,
    user_tenant_id,
    user_assigned_campus_ids,
    user_assigned_building_ids,
    true
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    full_name = EXCLUDED.full_name,
    phone = EXCLUDED.phone,
    role_id = EXCLUDED.role_id,
    tenant_id = EXCLUDED.tenant_id,
    assigned_campus_ids = EXCLUDED.assigned_campus_ids,
    assigned_building_ids = EXCLUDED.assigned_building_ids,
    active = EXCLUDED.active;
END;
$$;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION link_auth_user_to_profile TO authenticated;
GRANT EXECUTE ON FUNCTION link_auth_user_to_profile TO service_role;
