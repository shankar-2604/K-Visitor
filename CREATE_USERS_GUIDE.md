# How to Create Users in K-Visitor

## Method 1: Create First Admin User (Recommended)

### Step 1: Open Supabase Dashboard
1. Go to: https://uoeatwnofdpcwwsrdljc.supabase.co
2. Click on **Authentication** in the left sidebar
3. Click on **Users** tab

### Step 2: Create Auth User
1. Click the **"Add User"** button (top right)
2. Fill in the form:
   - **Email**: `admin@kvisitor.com`
   - **Password**: `admin123` (or choose your own)
   - **Auto Confirm User**: ✅ Check this box
3. Click **"Create User"**

### Step 3: Copy User ID
1. After the user is created, you'll see it in the users list
2. Click on the user email `admin@kvisitor.com`
3. **Copy the UID** (it looks like: `a1b2c3d4-e5f6-7890-abcd-ef1234567890`)

### Step 4: Link to Profile
1. In Supabase Dashboard, click **SQL Editor** in the left sidebar
2. Click **"New Query"**
3. Paste this SQL and **replace `PASTE_USER_ID_HERE`** with the UID you copied:

```sql
SELECT link_auth_user_to_profile(
  'PASTE_USER_ID_HERE'::uuid,  -- Replace with your copied UID
  'admin@kvisitor.com',
  'System Administrator',
  '555-0000',
  'super_admin'
);
```

4. Click **RUN** (or press Ctrl+Enter)
5. You should see "Success. No rows returned"

### Step 5: Login to K-Visitor
1. Open the K-Visitor app
2. Login with:
   - **Email**: `admin@kvisitor.com`
   - **Password**: `admin123` (or the password you chose)
3. Done! 🎉

---

## Method 2: Create Additional Users Through the App

Once you're logged in as a Super Admin, you can create users directly in the app:

### Step 1: Navigate to Admin Tab
1. Login as Super Admin
2. Click on the **Admin** tab at the bottom
3. Make sure you're on the **Users** section

### Step 2: Create New User
1. Click the **"+"** button (top right)
2. Fill in the form:
   - **Full Name**: User's name
   - **Email**: User's email address
   - **Password**: Choose a secure password
   - **Phone**: Optional phone number
   - **Role**: Select appropriate role:
     - **Super Admin**: Full system access
     - **Campus Admin**: Manage specific campuses
     - **Tenant Admin**: Manage visitors for their company
     - **Security Staff**: Check-in/out operations

3. Click **Save**
4. The user can now login with their email and password!

---

## Quick Start Example

Here's a complete example to create your first admin:

1. **Go to Supabase**: https://uoeatwnofdpcwwsrdljc.supabase.co
2. **Authentication > Users > Add User**
   - Email: `admin@kvisitor.com`
   - Password: `admin123`
   - Auto Confirm: ✅
3. **Copy the UID** from the created user
4. **SQL Editor > New Query**:
   ```sql
   SELECT link_auth_user_to_profile(
     'a1b2c3d4-e5f6-7890-abcd-ef1234567890'::uuid,  -- Your actual UID
     'admin@kvisitor.com',
     'System Administrator',
     '555-0000',
     'super_admin'
   );
   ```
5. **Run the query**
6. **Login to K-Visitor** with `admin@kvisitor.com` / `admin123`

---

## User Roles Explained

### 🔴 Super Admin
- **Full access** to everything
- Can create and manage all users
- Access to all campuses, buildings, tenants
- Can use Emergency Mode and Blacklist
- View all analytics and reports

**Use Case**: System administrators, property management leadership

### 🟡 Campus Admin
- Manage **assigned campuses** only
- View and manage visitors for their locations
- Cannot create users or access admin functions
- Can manage master data (campuses, buildings, tenants)

**Use Case**: Campus managers, regional supervisors

### 🟢 Tenant Admin
- Pre-register visitors **for their company only**
- View their company's visitor logs
- Cannot see other companies' data
- No access to master data or admin functions

**Use Case**: Office managers, receptionists within tenant companies

### 🔵 Security Staff
- Check-in and check-out visitors
- View logs for **assigned buildings** only
- Limited to operational functions
- Cannot access admin or master data

**Use Case**: Front desk staff, security guards

---

## Troubleshooting

### "Email not confirmed" error
- When creating user in Supabase, make sure to check **"Auto Confirm User"**

### "User profile not found" error
- You created the auth user but didn't run the SQL query to link it
- Go back to Step 4 above and run the `link_auth_user_to_profile` function

### Can't see Admin tab
- Admin tab is only visible to Super Admins
- Make sure you used role `'super_admin'` in the SQL query

### Wrong role assigned
- Run this SQL to update the user's role:
```sql
UPDATE users
SET role_id = (SELECT id FROM roles WHERE name = 'super_admin')
WHERE email = 'admin@kvisitor.com';
```

---

## Need Help?

Check the SETUP.md file for more detailed information about the system architecture and features.
