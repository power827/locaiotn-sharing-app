const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const sqlite3 = require('sqlite3').verbose();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Database setup
const db = new sqlite3.Database('location_app.db');

// Initialize database tables
db.serialize(() => {
  // Users table
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  // Locations table
  db.run(`CREATE TABLE IF NOT EXISTS locations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    latitude REAL NOT NULL,
    longitude REAL NOT NULL,
    accuracy REAL,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users (id)
  )`);

  // Geofences table
  db.run(`CREATE TABLE IF NOT EXISTS geofences (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    latitude REAL NOT NULL,
    longitude REAL NOT NULL,
    radius REAL NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users (id)
  )`);

  // Place alerts table (for arrival/departure notifications)
  db.run(`CREATE TABLE IF NOT EXISTS place_alerts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    place_name TEXT NOT NULL,
    latitude REAL NOT NULL,
    longitude REAL NOT NULL,
    radius REAL DEFAULT 10,
    alert_on_arrival INTEGER DEFAULT 1,
    alert_on_departure INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users (id)
  )`);

  // Emergency contacts table
  db.run(`CREATE TABLE IF NOT EXISTS emergency_contacts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    contact_name TEXT NOT NULL,
    phone_number TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users (id)
  )`);
});

// Authentication middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.sendStatus(401);
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) return res.sendStatus(403);
    req.user = user;
    next();
  });
};

// Routes
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// User registration
app.post('/api/register', async (req, res) => {
  const { username, email, password } = req.body;
  
  if (!username || !email || !password) {
    return res.status(400).json({ error: 'All fields are required' });
  }

  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    
    db.run(
      'INSERT INTO users (username, email, password) VALUES (?, ?, ?)',
      [username, email, hashedPassword],
      function(err) {
        if (err) {
          if (err.message.includes('UNIQUE constraint failed')) {
            return res.status(400).json({ error: 'Username or email already exists' });
          }
          return res.status(500).json({ error: 'Database error' });
        }
        
        const token = jwt.sign(
          { userId: this.lastID, username },
          process.env.JWT_SECRET,
          { expiresIn: '24h' }
        );
        
        res.json({ token, userId: this.lastID, username });
      }
    );
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// User login
app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }

  db.get(
    'SELECT * FROM users WHERE username = ?',
    [username],
    async (err, user) => {
      if (err) return res.status(500).json({ error: 'Database error' });
      if (!user) return res.status(401).json({ error: 'Invalid credentials' });

      try {
        const validPassword = await bcrypt.compare(password, user.password);
        if (!validPassword) {
          return res.status(401).json({ error: 'Invalid credentials' });
        }

        const token = jwt.sign(
          { userId: user.id, username: user.username },
          process.env.JWT_SECRET,
          { expiresIn: '24h' }
        );

        res.json({ token, userId: user.id, username: user.username });
      } catch (error) {
        res.status(500).json({ error: 'Server error' });
      }
    }
  );
});

// Get all users (for partner selection)
app.get('/api/users', authenticateToken, (req, res) => {
  db.all(
    'SELECT id, username, email FROM users WHERE id != ?',
    [req.user.userId],
    (err, users) => {
      if (err) return res.status(500).json({ error: 'Database error' });
      res.json(users);
    }
  );
});

// Helper function to calculate distance between two points
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371000; // Earth's radius in meters
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c; // Distance in meters
}

// Update location
app.post('/api/location', authenticateToken, (req, res) => {
  const { latitude, longitude, accuracy } = req.body;
  
  if (!latitude || !longitude) {
    return res.status(400).json({ error: 'Latitude and longitude are required' });
  }

  db.run(
    'INSERT INTO locations (user_id, latitude, longitude, accuracy) VALUES (?, ?, ?, ?)',
    [req.user.userId, latitude, longitude, accuracy || null],
    function(err) {
      if (err) return res.status(500).json({ error: 'Database error' });
      
      // Check for place alerts (geofencing)
      db.all(
        'SELECT * FROM place_alerts WHERE user_id = ?',
        [req.user.userId],
        (err, alerts) => {
          if (!err && alerts) {
            alerts.forEach(alert => {
              const distance = calculateDistance(latitude, longitude, alert.latitude, alert.longitude);
              const isInside = distance <= alert.radius;
              
              // Check if user entered or left the geofence
              // For simplicity, we'll emit an alert every time they're inside
              if (isInside) {
                io.emit('placeAlert', {
                  userId: req.user.userId,
                  username: req.user.username,
                  placeName: alert.place_name,
                  latitude,
                  longitude,
                  distance: Math.round(distance),
                  timestamp: new Date().toISOString(),
                  message: `${req.user.username} arrived at ${alert.place_name}`
                });
              }
            });
          }
        }
      );
      
      // Emit location update to all connected clients
      io.emit('locationUpdate', {
        userId: req.user.userId,
        username: req.user.username,
        latitude,
        longitude,
        accuracy,
        timestamp: new Date().toISOString()
      });
      
      res.json({ success: true, locationId: this.lastID });
    }
  );
});

// Get location history
app.get('/api/locations/:userId', authenticateToken, (req, res) => {
  const { userId } = req.params;
  const { limit = 100 } = req.query;

  db.all(
    'SELECT * FROM locations WHERE user_id = ? ORDER BY timestamp DESC LIMIT ?',
    [userId, limit],
    (err, locations) => {
      if (err) return res.status(500).json({ error: 'Database error' });
      res.json(locations);
    }
  );
});

// Get current location of all users
app.get('/api/current-locations', authenticateToken, (req, res) => {
  db.all(`
    SELECT u.id, u.username, l.latitude, l.longitude, l.accuracy, l.timestamp
    FROM users u
    LEFT JOIN locations l ON u.id = l.user_id
    WHERE l.id IN (
      SELECT MAX(id) FROM locations WHERE user_id = u.id
    )
  `, (err, locations) => {
    if (err) return res.status(500).json({ error: 'Database error' });
    res.json(locations);
  });
});

// Get place alerts for a user
app.get('/api/place-alerts', authenticateToken, (req, res) => {
  db.all(
    'SELECT * FROM place_alerts WHERE user_id = ? ORDER BY created_at DESC',
    [req.user.userId],
    (err, alerts) => {
      if (err) return res.status(500).json({ error: 'Database error' });
      res.json(alerts);
    }
  );
});

// Add a new place alert
app.post('/api/place-alerts', authenticateToken, (req, res) => {
  const { place_name, latitude, longitude, radius = 10, alert_on_arrival = 1, alert_on_departure = 1 } = req.body;
  
  if (!place_name || !latitude || !longitude) {
    return res.status(400).json({ error: 'Place name, latitude, and longitude are required' });
  }

  db.run(
    'INSERT INTO place_alerts (user_id, place_name, latitude, longitude, radius, alert_on_arrival, alert_on_departure) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [req.user.userId, place_name, latitude, longitude, radius, alert_on_arrival, alert_on_departure],
    function(err) {
      if (err) return res.status(500).json({ error: 'Database error' });
      res.json({ success: true, alertId: this.lastID });
    }
  );
});

// Delete a place alert
app.delete('/api/place-alerts/:id', authenticateToken, (req, res) => {
  const { id } = req.params;
  
  db.run(
    'DELETE FROM place_alerts WHERE id = ? AND user_id = ?',
    [id, req.user.userId],
    function(err) {
      if (err) return res.status(500).json({ error: 'Database error' });
      if (this.changes === 0) {
        return res.status(404).json({ error: 'Alert not found' });
      }
      res.json({ success: true });
    }
  );
});

// Socket.io connection handling
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  socket.on('join', (data) => {
    socket.join(data.userId);
    console.log(`User ${data.userId} joined room`);
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Open http://localhost:${PORT} in your browser`);
});
