# Personal Location Sharing App - Installation Guide

## Quick Start

1. **Install Node.js** (if not already installed)
   - Download from https://nodejs.org/
   - Choose the LTS version

2. **Install Dependencies**
   ```bash
   npm install
   ```

3. **Set up Environment Variables**
   - Copy `env.example` to `.env`
   - Edit `.env` and add your configuration:
   ```
   PORT=3000
   JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
   GOOGLE_MAPS_API_KEY=your-google-maps-api-key-here
   NODE_ENV=development
   ```

4. **Start the Server**
   ```bash
   npm start
   ```

5. **Open Your Browser**
   - Go to `http://localhost:3000`
   - Register accounts for both you and your girlfriend
   - Start sharing locations!

## Optional: Google Maps Integration

To enable full map functionality:

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing one
3. Enable the Maps JavaScript API
4. Create an API key
5. Add the API key to your `.env` file
6. Restart the server

## Features Included

✅ **Real-time Location Sharing** - See each other's live location
✅ **User Authentication** - Secure login/registration
✅ **Location History** - Track where you've been
✅ **Emergency Alerts** - Send SOS notifications
✅ **Mobile-Friendly** - Works on phones and tablets
✅ **Privacy Controls** - Your data stays private
✅ **Offline Support** - Basic functionality without internet

## Security Notes

- All location data is stored locally in SQLite database
- No third-party tracking or data sharing
- JWT tokens for secure authentication
- HTTPS recommended for production use

## Troubleshooting

**"Cannot find module" errors:**
- Run `npm install` again
- Make sure you're in the project directory

**Location not updating:**
- Check browser permissions for location access
- Ensure HTTPS in production (required for geolocation)

**Database errors:**
- Delete `location_app.db` and restart the server
- The database will be recreated automatically

## Production Deployment

For production use:

1. Set `NODE_ENV=production` in `.env`
2. Use a strong, unique `JWT_SECRET`
3. Set up HTTPS/SSL certificate
4. Use a proper database (PostgreSQL/MySQL)
5. Set up process manager (PM2)
6. Configure reverse proxy (Nginx)

## Support

This is a personal project. For issues:
1. Check the console for error messages
2. Verify all environment variables are set
3. Ensure Node.js version is 14+ 
4. Check browser compatibility

Enjoy staying connected with your loved one! 💕
