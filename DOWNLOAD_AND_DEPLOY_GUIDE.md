# Complete Download and Deployment Guide

This guide will help you download your K-Visitor app files to your local computer and deploy them to your private server.

---

## Part 1: Download Files to Your Local Computer

### Method 1: Using Git (Recommended)

If you have Git installed on your local computer:

1. **Open Terminal/Command Prompt** on your computer

2. **Navigate to where you want to save the project:**
   ```bash
   cd Documents
   # or wherever you want to save it
   ```

3. **Clone the repository:**
   ```bash
   git clone [YOUR_REPOSITORY_URL] k-visitor-app
   cd k-visitor-app
   ```

4. **Verify files downloaded:**
   ```bash
   ls -la
   # You should see all project files including app/, components/, etc.
   ```

---

### Method 2: Download as ZIP (Alternative)

If you don't have Git or prefer a direct download:

1. **From the project interface:**
   - Look for "Download" or "Export" button
   - Select "Download as ZIP"
   - Save to your computer

2. **Extract the ZIP file:**
   - Right-click the downloaded ZIP
   - Select "Extract All" or "Unzip"
   - Choose destination folder

3. **Open the folder** in Terminal/Command Prompt

---

## Part 2: Set Up Project Locally

### Step 1: Install Required Software

1. **Install Node.js (v18 or higher)**
   - Download from: https://nodejs.org/
   - Choose LTS version
   - Verify installation:
     ```bash
     node --version
     npm --version
     ```

2. **Install Git** (if not already installed)
   - Download from: https://git-scm.com/
   - Follow installation wizard

---

### Step 2: Install Project Dependencies

1. **Open Terminal/Command Prompt** in your project folder

2. **Install all dependencies:**
   ```bash
   npm install
   ```

   This will install all required packages (may take 2-5 minutes)

3. **Verify installation:**
   ```bash
   npm list --depth=0
   # Should show all installed packages
   ```

---

### Step 3: Configure Environment Variables

1. **Locate the `.env` file** in your project root

2. **Verify it contains your Supabase credentials:**
   ```
   EXPO_PUBLIC_SUPABASE_URL=your_supabase_url
   EXPO_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```

3. **Keep this file secure** - never share these credentials publicly

---

### Step 4: Test Locally

1. **Run the development server:**
   ```bash
   npm run dev
   ```

2. **Open your browser** and visit the URL shown (usually http://localhost:8081)

3. **Test the app** to make sure everything works

4. **Stop the server** when done: Press `Ctrl+C`

---

## Part 3: Build for Production

### Step 1: Build the Web Version

1. **Run the build command:**
   ```bash
   npm run build:web
   ```

2. **Wait for build to complete** (may take 1-2 minutes)

3. **Verify build output:**
   ```bash
   ls dist/
   ```

   You should see:
   - `index.html`
   - `_expo/` folder
   - `assets/` folder
   - `favicon.ico`

---

## Part 4: Deploy to Your Private Server

### Prerequisites

Before deploying, ensure your server has:
- Web server software (Apache, Nginx, or similar)
- SSH access
- Domain name or IP address (optional but recommended)

---

### Option A: Deploy to Apache Server

#### Step 1: Prepare Your Server

1. **Connect to your server via SSH:**
   ```bash
   ssh username@your-server-ip
   ```

2. **Install Apache** (if not already installed):
   ```bash
   # Ubuntu/Debian
   sudo apt update
   sudo apt install apache2

   # CentOS/RHEL
   sudo yum install httpd
   ```

3. **Start Apache:**
   ```bash
   # Ubuntu/Debian
   sudo systemctl start apache2
   sudo systemctl enable apache2

   # CentOS/RHEL
   sudo systemctl start httpd
   sudo systemctl enable httpd
   ```

#### Step 2: Upload Your Files

1. **From your local computer**, upload the `dist` folder:
   ```bash
   scp -r dist/* username@your-server-ip:/var/www/html/k-visitor/
   ```

2. **Alternative: Use FTP/SFTP client** (like FileZilla):
   - Connect to your server
   - Upload entire `dist` folder contents
   - Target directory: `/var/www/html/k-visitor/`

#### Step 3: Configure Apache

1. **Create Apache configuration file:**
   ```bash
   sudo nano /etc/apache2/sites-available/k-visitor.conf
   ```

2. **Add this configuration:**
   ```apache
   <VirtualHost *:80>
       ServerName your-domain.com
       DocumentRoot /var/www/html/k-visitor

       <Directory /var/www/html/k-visitor>
           Options -Indexes +FollowSymLinks
           AllowOverride All
           Require all granted

           # Handle client-side routing
           RewriteEngine On
           RewriteBase /
           RewriteRule ^index\.html$ - [L]
           RewriteCond %{REQUEST_FILENAME} !-f
           RewriteCond %{REQUEST_FILENAME} !-d
           RewriteRule . /index.html [L]
       </Directory>

       ErrorLog ${APACHE_LOG_DIR}/k-visitor-error.log
       CustomLog ${APACHE_LOG_DIR}/k-visitor-access.log combined
   </VirtualHost>
   ```

3. **Enable the site and required modules:**
   ```bash
   sudo a2enmod rewrite
   sudo a2ensite k-visitor.conf
   sudo systemctl reload apache2
   ```

4. **Set proper permissions:**
   ```bash
   sudo chown -R www-data:www-data /var/www/html/k-visitor
   sudo chmod -R 755 /var/www/html/k-visitor
   ```

---

### Option B: Deploy to Nginx Server

#### Step 1: Prepare Your Server

1. **Connect to your server via SSH:**
   ```bash
   ssh username@your-server-ip
   ```

2. **Install Nginx** (if not already installed):
   ```bash
   # Ubuntu/Debian
   sudo apt update
   sudo apt install nginx

   # CentOS/RHEL
   sudo yum install nginx
   ```

3. **Start Nginx:**
   ```bash
   sudo systemctl start nginx
   sudo systemctl enable nginx
   ```

#### Step 2: Upload Your Files

1. **From your local computer**, upload the `dist` folder:
   ```bash
   scp -r dist/* username@your-server-ip:/var/www/k-visitor/
   ```

#### Step 3: Configure Nginx

1. **Create Nginx configuration file:**
   ```bash
   sudo nano /etc/nginx/sites-available/k-visitor
   ```

2. **Add this configuration:**
   ```nginx
   server {
       listen 80;
       server_name your-domain.com;

       root /var/www/k-visitor;
       index index.html;

       # Gzip compression
       gzip on;
       gzip_types text/plain text/css application/json application/javascript text/xml application/xml application/xml+rss text/javascript;

       location / {
           try_files $uri $uri/ /index.html;
       }

       # Cache static assets
       location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
           expires 1y;
           add_header Cache-Control "public, immutable";
       }

       # Security headers
       add_header X-Frame-Options "SAMEORIGIN" always;
       add_header X-Content-Type-Options "nosniff" always;
       add_header X-XSS-Protection "1; mode=block" always;
   }
   ```

3. **Enable the site:**
   ```bash
   sudo ln -s /etc/nginx/sites-available/k-visitor /etc/nginx/sites-enabled/
   sudo nginx -t
   sudo systemctl reload nginx
   ```

4. **Set proper permissions:**
   ```bash
   sudo chown -R www-data:www-data /var/www/k-visitor
   sudo chmod -R 755 /var/www/k-visitor
   ```

---

### Option C: Deploy Using Simple HTTP Server (Quick Testing)

For quick testing on your server without full web server setup:

1. **Upload files to your server**

2. **Navigate to the project folder:**
   ```bash
   cd /path/to/uploaded/dist
   ```

3. **Run a simple HTTP server:**
   ```bash
   # Using Python 3
   python3 -m http.server 8080

   # Or using Node.js (install http-server first)
   npx http-server -p 8080
   ```

4. **Access your app at:** `http://your-server-ip:8080`

⚠️ **Note:** This method is only for testing, not production use.

---

## Part 5: Configure SSL/HTTPS (Recommended)

### Using Let's Encrypt (Free SSL)

#### For Apache:

```bash
# Install Certbot
sudo apt install certbot python3-certbot-apache

# Get SSL certificate
sudo certbot --apache -d your-domain.com

# Auto-renewal is set up automatically
sudo certbot renew --dry-run
```

#### For Nginx:

```bash
# Install Certbot
sudo apt install certbot python3-certbot-nginx

# Get SSL certificate
sudo certbot --nginx -d your-domain.com

# Auto-renewal is set up automatically
sudo certbot renew --dry-run
```

After SSL setup, your app will be accessible at: `https://your-domain.com`

---

## Part 6: Post-Deployment Checklist

### ✅ Verify Deployment

1. **Access your app** in a web browser
2. **Test login functionality**
3. **Test visitor check-in/check-out**
4. **Test camera functionality**
5. **Test export features**
6. **Test on mobile devices**

### ✅ Security Checklist

- [ ] SSL/HTTPS is enabled
- [ ] Firewall is configured (ports 80 and 443 open)
- [ ] Server software is up to date
- [ ] File permissions are correct (755 for directories, 644 for files)
- [ ] `.env` file is NOT accessible via web
- [ ] Database access is restricted to your server IP

### ✅ Performance Optimization

1. **Enable caching** (already in Nginx config above)
2. **Enable compression** (already in Nginx config above)
3. **Monitor server resources:**
   ```bash
   htop
   # or
   top
   ```

---

## Part 7: Updating Your App

When you make changes and need to redeploy:

1. **Make changes locally**

2. **Test changes:**
   ```bash
   npm run dev
   ```

3. **Rebuild:**
   ```bash
   npm run build:web
   ```

4. **Upload new files:**
   ```bash
   scp -r dist/* username@your-server-ip:/var/www/html/k-visitor/
   ```

5. **Clear browser cache** or do a hard refresh (Ctrl+Shift+R)

---

## Troubleshooting

### Issue: App shows blank page

**Solution:**
- Check browser console for errors (F12)
- Verify all files uploaded correctly
- Check web server error logs
- Ensure `.env` variables are correct

### Issue: API requests failing

**Solution:**
- Verify Supabase credentials in `.env`
- Check browser console for CORS errors
- Verify server can reach Supabase (not blocked by firewall)

### Issue: Images not loading

**Solution:**
- Check file permissions: `chmod 644 /path/to/images/*`
- Verify files exist in correct location
- Check web server error logs

### Issue: 404 errors on refresh

**Solution:**
- Configure web server URL rewriting (see Apache/Nginx configs above)
- Ensure `try_files` or `RewriteRule` is set up correctly

---

## Support

If you encounter issues:

1. **Check server logs:**
   ```bash
   # Apache
   sudo tail -f /var/log/apache2/k-visitor-error.log

   # Nginx
   sudo tail -f /var/log/nginx/error.log
   ```

2. **Check browser console** (F12 → Console tab)

3. **Verify Supabase connection** in Supabase dashboard

---

## Summary of Key Locations

- **Project files:** `/path/to/k-visitor-app/`
- **Build output:** `/path/to/k-visitor-app/dist/`
- **Web server directory (Apache):** `/var/www/html/k-visitor/`
- **Web server directory (Nginx):** `/var/www/k-visitor/`
- **Apache config:** `/etc/apache2/sites-available/k-visitor.conf`
- **Nginx config:** `/etc/nginx/sites-available/k-visitor`
- **Environment variables:** `/path/to/k-visitor-app/.env`

---

## Quick Reference Commands

```bash
# Build the app
npm run build:web

# Upload to server
scp -r dist/* user@server:/var/www/html/k-visitor/

# Restart Apache
sudo systemctl restart apache2

# Restart Nginx
sudo systemctl restart nginx

# Check logs (Apache)
sudo tail -f /var/log/apache2/k-visitor-error.log

# Check logs (Nginx)
sudo tail -f /var/log/nginx/error.log
```

---

**🎉 Congratulations!** Your K-Visitor app should now be successfully deployed and accessible from your private server!
