# K-Visitor Setup Guide

## Quick Start

### 1. Initial Setup

The database and sample data have been automatically created. You now need to create your first admin user.

### 2. Create Admin User

**Option A: Using Supabase Dashboard**

1. Go to your Supabase project dashboard: https://uoeatwnofdpcwwsrdljc.supabase.co
2. Navigate to Authentication > Users
3. Click "Add User"
4. Create a user with:
   - Email: `admin@kvisitor.com`
   - Password: `admin123` (or your preferred password)
   - Auto Confirm User: Yes

5. After creating the auth user, go to SQL Editor and run:

```sql
INSERT INTO users (id, email, full_name, phone, role_id, active)
VALUES (
  'PASTE_USER_ID_HERE',  -- Replace with the UUID from the auth user
  'admin@kvisitor.com',
  'System Administrator',
  '555-0000',
  (SELECT id FROM roles WHERE name = 'super_admin'),
  true
);
```

**Option B: Using SQL Editor Directly**

Run this in the Supabase SQL Editor:

```sql
-- This creates both the auth user and profile
DO $$
DECLARE
  new_user_id uuid;
BEGIN
  -- Note: You'll need to use Supabase Auth API to create the actual auth user
  -- This is just a placeholder to show the structure

  -- After creating via Auth API, insert the profile:
  -- Replace 'your-auth-user-id' with actual user ID
  INSERT INTO users (id, email, full_name, phone, role_id, active)
  SELECT
    'your-auth-user-id'::uuid,
    'admin@kvisitor.com',
    'System Administrator',
    '555-0000',
    r.id,
    true
  FROM roles r
  WHERE r.name = 'super_admin';
END $$;
```

### 3. Login

Once the admin user is created:

1. Open the app
2. Login with:
   - Email: `admin@kvisitor.com`
   - Password: (the password you set)

### 4. Sample Data

The database includes:
- **2 Campuses**: Downtown Campus, Tech Park Campus
- **3 Buildings**: Building A, Building B, Innovation Center
- **5 Tenants**: TechCorp Inc, Design Studio Pro, Legal Associates LLC, StartupHub Ventures, DataSystems Corp

### 5. Creating Additional Users

As a Super Admin, you can create additional users through the Admin tab:

1. Navigate to Admin tab
2. Click the "+" button
3. Fill in user details
4. Assign appropriate role:
   - **Super Admin**: Full access to everything
   - **Campus Admin**: Manage specific campuses
   - **Tenant Admin**: Pre-register visitors for their company
   - **Security Staff**: Check-in/out visitors at specific buildings

## Roles & Permissions

### Super Admin
- Full access to all features
- Can manage all campuses, buildings, and tenants
- Can create and manage all users
- Access to emergency mode and blacklist
- View all visitor logs and analytics

### Campus Admin
- Manage assigned campuses
- View and manage visitors for assigned locations
- Cannot create users or access admin functions

### Tenant Admin
- Pre-register visitors for their company
- View their company's visitor logs
- Cannot access other companies' data

### Security Staff
- Check-in and check-out visitors
- View logs for assigned buildings
- Limited to operational functions

## Features Overview

### Dashboard
- Live visitor count
- Weekly statistics
- Today's appointments
- Overdue visitor alerts
- Quick access to main functions

### Pre-Register
- Create visitor appointments
- Generate QR codes for quick check-in
- Auto-send invitations (email/WhatsApp ready)

### Check-In/Check-Out
- Scan QR codes for pre-registered visitors
- Walk-in registration
- Photo capture capability
- Digital pass generation
- One-click check-out

### Logs & Reports
- Complete visitor history
- Advanced filtering
- Export functionality
- Real-time updates

### Master Data
- Manage campuses, buildings, tenants
- Hierarchical data structure
- Active/inactive status management

### Admin
- User management
- Emergency evacuation list
- Blacklist/watchlist
- Analytics dashboard

## Environment Variables

The app uses these environment variables (already configured):

```
EXPO_PUBLIC_SUPABASE_URL=https://uoeatwnofdpcwwsrdljc.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

## Support

For issues or questions, check the database tables:
- `roles` - User roles and permissions
- `users` - User profiles
- `campuses` - Campus locations
- `buildings` - Buildings in campuses
- `tenants` - Tenant companies
- `visitors` - Visitor registrations
- `visitor_logs` - Check-in/out records
- `blacklist` - Restricted visitors

## Security Notes

1. **Change default passwords** in production
2. **Review RLS policies** before going live
3. **Configure email/WhatsApp** integrations for invitations
4. **Set up proper backup** procedures
5. **Monitor blacklist** entries regularly
6. All visitor passes expire at **8:00 PM** daily
