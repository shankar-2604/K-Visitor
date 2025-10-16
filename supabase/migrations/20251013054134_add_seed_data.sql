/*
  # Seed Data for K-Visitor Application
  
  ## Overview
  Adds initial seed data for testing and development purposes.
  
  ## Data Added
  
  1. **Sample Campuses** - 2 sample campuses
  2. **Sample Buildings** - 3 buildings across campuses
  3. **Sample Tenants** - 5 tenant companies
  4. **Admin User** - A super admin user for initial login
  
  ## Login Credentials
  
  Email: admin@kvisitor.com
  Password: admin123
  
  Note: This is for development/testing only. Change credentials in production.
*/

-- Insert sample campuses
INSERT INTO campuses (name, address, active) VALUES
  ('Downtown Campus', '123 Main Street, City Center', true),
  ('Tech Park Campus', '456 Innovation Drive, Tech District', true)
ON CONFLICT DO NOTHING;

-- Insert sample buildings
INSERT INTO buildings (campus_id, name, floors, main_contact, active)
SELECT 
  c.id,
  'Building A',
  10,
  'John Doe - 555-0101',
  true
FROM campuses c WHERE c.name = 'Downtown Campus'
ON CONFLICT DO NOTHING;

INSERT INTO buildings (campus_id, name, floors, main_contact, active)
SELECT 
  c.id,
  'Building B',
  8,
  'Jane Smith - 555-0102',
  true
FROM campuses c WHERE c.name = 'Downtown Campus'
ON CONFLICT DO NOTHING;

INSERT INTO buildings (campus_id, name, floors, main_contact, active)
SELECT 
  c.id,
  'Innovation Center',
  5,
  'Bob Johnson - 555-0201',
  true
FROM campuses c WHERE c.name = 'Tech Park Campus'
ON CONFLICT DO NOTHING;

-- Insert sample tenants
INSERT INTO tenants (building_id, company_name, floor_number, office_number, contact_person, contact_email, contact_phone, active)
SELECT 
  b.id,
  'TechCorp Inc',
  '3rd Floor',
  'Suite 301-305',
  'Alice Williams',
  'alice@techcorp.com',
  '555-1001',
  true
FROM buildings b WHERE b.name = 'Building A'
LIMIT 1
ON CONFLICT DO NOTHING;

INSERT INTO tenants (building_id, company_name, floor_number, office_number, contact_person, contact_email, contact_phone, active)
SELECT 
  b.id,
  'Design Studio Pro',
  '5th Floor',
  'Suite 501',
  'Mike Davis',
  'mike@designstudio.com',
  '555-1002',
  true
FROM buildings b WHERE b.name = 'Building A'
LIMIT 1
ON CONFLICT DO NOTHING;

INSERT INTO tenants (building_id, company_name, floor_number, office_number, contact_person, contact_email, contact_phone, active)
SELECT 
  b.id,
  'Legal Associates LLC',
  '2nd Floor',
  'Suite 201-203',
  'Sarah Brown',
  'sarah@legalassociates.com',
  '555-1003',
  true
FROM buildings b WHERE b.name = 'Building B'
LIMIT 1
ON CONFLICT DO NOTHING;

INSERT INTO tenants (building_id, company_name, floor_number, office_number, contact_person, contact_email, contact_phone, active)
SELECT 
  b.id,
  'StartupHub Ventures',
  '1st Floor',
  'Suite 101-110',
  'Tom Wilson',
  'tom@startuphub.com',
  '555-2001',
  true
FROM buildings b WHERE b.name = 'Innovation Center'
LIMIT 1
ON CONFLICT DO NOTHING;

INSERT INTO tenants (building_id, company_name, floor_number, office_number, contact_person, contact_email, contact_phone, active)
SELECT 
  b.id,
  'DataSystems Corp',
  '3rd Floor',
  'Suite 301',
  'Lisa Anderson',
  'lisa@datasystems.com',
  '555-2002',
  true
FROM buildings b WHERE b.name = 'Innovation Center'
LIMIT 1
ON CONFLICT DO NOTHING;

-- Note: Admin user will need to be created via Supabase Auth
-- After creating auth user, add their profile to users table
-- For now, we'll create a placeholder that can be updated with actual auth user ID

-- The following comment shows how to create the admin user
-- This would be done after signup through the app or Supabase dashboard:
/*
  After creating a user with email admin@kvisitor.com in Supabase Auth:
  
  INSERT INTO users (id, email, full_name, phone, role_id, active)
  VALUES (
    'auth-user-uuid-here',
    'admin@kvisitor.com',
    'System Administrator',
    '555-0000',
    (SELECT id FROM roles WHERE name = 'super_admin'),
    true
  );
*/
