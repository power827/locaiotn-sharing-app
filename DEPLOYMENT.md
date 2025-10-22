# Deployment Guide for Hostinger

## 🚀 Deploying Your Personal Location Sharing App

### **Prerequisites:**
- Hostinger account with Node.js hosting
- SSH access to your server
- Your completed app files

### **Step 1: Prepare Your App for Production**

1. **Update your `.env` file for production:**
```env
PORT=3000
JWT_SECRET=your-super-strong-production-secret-key-change-this
GOOGLE_MAPS_API_KEY=your-google-maps-api-key-here
NODE_ENV=production
```

2. **Create a production-ready `package.json`:**
```json
{
  "name": "personal-location-sharing",
  "version": "1.0.0",
  "description": "Personal location sharing app for couples",
  "main": "server.js",
  "scripts": {
    "start": "node server.js",
    "dev": "nodemon server.js"
  },
  "dependencies": {
    "express": "^4.18.2",
    "socket.io": "^4.7.2",
    "sqlite3": "^5.1.6",
    "jsonwebtoken": "^9.0.2",
    "bcryptjs": "^2.4.3",
    "cors": "^2.8.5",
    "dotenv": "^16.3.1",
    "uuid": "^9.0.0"
  },
  "engines": {
    "node": ">=14.0.0"
  }
}
```

### **Step 2: Upload to Hostinger**

#### **Option A: Using File Manager (Easiest)**
1. **Login to Hostinger control panel**
2. **Go to File Manager**
3. **Navigate to `public_html` folder**
4. **Upload all your files** (zip them first, then extract on server)

#### **Option B: Using Git (Recommended)**
1. **Create a GitHub repository**
2. **Upload your code to GitHub**
3. **On Hostinger, use Git to clone your repository**

### **Step 3: Configure Node.js on Hostinger**

1. **Go to Node.js section in Hostinger control panel**
2. **Create new Node.js application:**
   - **App Name:** `location-sharing`
   - **Node.js Version:** 18.x or 20.x
   - **App Root:** `/public_html` (or your chosen directory)
   - **App URL:** Your domain or subdomain
   - **Startup File:** `server.js`

### **Step 4: Install Dependencies**

**Via SSH or Terminal in Hostinger:**
```bash
cd /public_html
npm install
```

### **Step 5: Start Your Application**

**In Hostinger Node.js manager:**
- **Start Command:** `npm start`
- **Or:** `node server.js`

### **Step 6: Configure Domain**

1. **Point your domain/subdomain to the Node.js app**
2. **Enable SSL certificate** (free Let's Encrypt)
3. **Test your app:** `https://yourdomain.com`

### **Step 7: Database Setup**

**Your SQLite database (`location_app.db`) will work as-is, but for production consider:**
- **Backup regularly**
- **Consider PostgreSQL/MySQL for better performance**

## 🔧 **Production Optimizations**

### **Security Enhancements:**
```javascript
// Add to server.js
app.use(helmet()); // Security headers
app.use(rateLimit({ // Rate limiting
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
}));
```

### **Process Management:**
```bash
# Install PM2 for process management
npm install -g pm2
pm2 start server.js --name "location-app"
pm2 startup
pm2 save
```

## 🌐 **Real-Time Features in Production**

### **WebSocket Configuration:**
Your app already handles:
- ✅ **CORS for cross-origin requests**
- ✅ **WebSocket connections**
- ✅ **Real-time location updates**
- ✅ **User presence tracking**

### **Testing Real-Time Features:**
1. **Open your app on two devices**
2. **Login with different accounts**
3. **Share locations on both devices**
4. **Watch markers move in real-time!**

## 📱 **Mobile Access**

Your app is **mobile-friendly** and works on:
- ✅ **Smartphones** (iOS/Android)
- ✅ **Tablets**
- ✅ **Desktop browsers**
- ✅ **Progressive Web App** (can be installed on phones)

## 🔒 **Security Notes**

- **HTTPS Required** - Location data must be encrypted
- **Strong JWT Secret** - Use a long, random string
- **Regular Backups** - Backup your database regularly
- **Update Dependencies** - Keep packages updated

## 🎯 **Final Result**

After deployment, you'll have:
- **Real-time location sharing** between you and your girlfriend
- **Access from anywhere** via your domain
- **Mobile-friendly interface**
- **Secure, private data**
- **No subscription fees**

Your personal Life360 alternative will be live and working! 💕
