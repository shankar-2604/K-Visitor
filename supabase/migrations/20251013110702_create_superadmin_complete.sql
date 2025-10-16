/*
  # Create Super Admin User Directly
  
  ## Overview
  Creates a complete super admin user with both auth credentials and profile.
  
  ## What This Does
  1. Checks if user exists, creates if not
  2. Creates an auth.users entry with email and encrypted password
  3. Links it to the public.users table with super_admin role
  
  ## Credentials Created
  - Email: shankar@kalyanidevelopers.net
  - Password: 10080@Hr
  - Role: super_admin
  
  ## Security
  - Password is properly encrypted using crypt()
  - User is auto-confirmed (email_confirmed_at is set)
  - Full access granted via super_admin role
*/

-- Ensure we have the pgcrypto extension for password hashing
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Create the super admin user
DO $$
DECLARE
  new_user_id uuid;
  super_admin_role_id uuid;
BEGIN
  -- Get super_admin role ID
  SELECT id INTO super_admin_role_id FROM roles WHERE name = 'super_admin';
  
  IF super_admin_role_id IS NULL THEN
    RAISE EXCEPTION 'super_admin role not found';
  END IF;
  
  -- Check if auth user already exists
  SELECT id INTO new_user_id 
  FROM auth.users 
  WHERE email = 'shankar@kalyanidevelopers.net';
  
  -- If user doesn't exist, create it
  IF new_user_id IS NULL THEN
    INSERT INTO auth.users (
      id,
      instance_id,
      email,
      encrypted_password,
      email_confirmed_at,
      raw_app_meta_data,
      raw_user_meta_data,
      created_at,
      updated_at,
      confirmation_token,
      recovery_token,
      email_change_token_new,
      email_change,
      aud,
      role
    )
    VALUES (
      gen_random_uuid(),
      '00000000-0000-0000-0000-000000000000',
      'shankar@kalyanidevelopers.net',
      crypt('10080@Hr', gen_salt('bf')),
      now(),
      '{"provider":"email","providers":["email"]}',
      '{}',
      now(),
      now(),
      '',
      '',
      '',
      '',
      'authenticated',
      'authenticated'
    )
    RETURNING id INTO new_user_id;
    
    RAISE NOTICE 'Created auth user with ID: %', new_user_id;
  ELSE
    -- Update existing user's password
    UPDATE auth.users
    SET 
      encrypted_password = crypt('10080@Hr', gen_salt('bf')),
      email_confirmed_at = now(),
      updated_at = now()
    WHERE id = new_user_id;
    
    RAISE NOTICE 'Updated existing auth user with ID: %', new_user_id;
  END IF;
  
  -- Create or update profile in users table
  INSERT INTO users (
    id,
    email,
    full_name,
    role_id,
    active
  )
  VALUES (
    new_user_id,
    'shankar@kalyanidevelopers.net',
    'Shankar (Super Admin)',
    super_admin_role_id,
    true
  )
  ON CONFLICT (id) DO UPDATE SET
    role_id = super_admin_role_id,
    full_name = 'Shankar (Super Admin)',
    active = true,
    email = 'shankar@kalyanidevelopers.net';
    
  RAISE NOTICE 'Created/updated user profile for: %', new_user_id;
END $$;
