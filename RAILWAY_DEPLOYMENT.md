# Railway Deployment Guide

## 🚀 Deploy Your Location Sharing App to Railway

### **Step 1: Create Railway Account**
1. **Go to** [railway.app](https://railway.app)
2. **Sign up** with GitHub (recommended)
3. **Connect your GitHub account**

### **Step 2: Prepare Your Code**
1. **Create a GitHub repository**
2. **Upload your project files** to GitHub
3. **Make sure these files are included:**
   - `server.js`
   - `package.json`
   - `public/` folder
   - `.env` (we'll configure this in Railway)

### **Step 3: Deploy to Railway**
1. **Go to Railway dashboard**
2. **Click "New Project"**
3. **Select "Deploy from GitHub repo"**
4. **Choose your repository**
5. **Railway will automatically detect** it's a Node.js app

### **Step 4: Configure Environment Variables**
In Railway dashboard:
1. **Go to your project**
2. **Click "Variables" tab**
3. **Add these variables:**
   ```
   PORT=3000
   JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
   NODE_ENV=production
   ```

### **Step 5: Deploy**
1. **Railway will automatically build** your app
2. **Wait for deployment** to complete
3. **Get your app URL** (something like `https://your-app-name.up.railway.app`)

### **Step 6: Custom Domain (Optional)**
1. **Go to "Settings"** in your Railway project
2. **Click "Domains"**
3. **Add your custom domain** (`onedevmca.com`)
4. **Update DNS** to point to Railway

## 🎯 **Railway Advantages:**

- ✅ **Free tier** with generous limits
- ✅ **Automatic deployments** from GitHub
- ✅ **Built-in SSL** certificates
- ✅ **Easy environment** variable management
- ✅ **Automatic scaling**
- ✅ **Great for Node.js** apps

## 📱 **After Deployment:**

Your app will be accessible at:
- **Railway URL:** `https://your-app-name.up.railway.app`
- **Custom domain:** `https://onedevmca.com` (if configured)

## 🔧 **Troubleshooting:**

### **If deployment fails:**
1. **Check Railway logs** for errors
2. **Verify all dependencies** are in `package.json`
3. **Make sure `server.js`** is the main file

### **If app doesn't work:**
1. **Check environment variables** are set
2. **Verify port** is set to `3000`
3. **Check Railway logs** for runtime errors

## 🚀 **Quick Start:**

1. **Upload your code to GitHub**
2. **Connect Railway to GitHub**
3. **Deploy automatically**
4. **Configure environment variables**
5. **Your app is live!**

Railway will handle everything else automatically! 🎉
