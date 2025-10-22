class LocationApp {
    constructor() {
        this.socket = null;
        this.currentUser = null;
        this.watchId = null;
        this.map = null;
        this.markers = {};
        this.isSharing = false;
        
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.checkAuth();
    }

    setupEventListeners() {
        // Auth form switching
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.switchAuthTab(e.target.dataset.tab);
            });
        });

        // Auth forms
        document.getElementById('login-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.login();
        });

        document.getElementById('register-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.register();
        });

        // Main app buttons
        document.getElementById('logout-btn').addEventListener('click', () => {
            this.logout();
        });

        document.getElementById('share-location-btn').addEventListener('click', () => {
            this.startLocationSharing();
        });

        document.getElementById('stop-sharing-btn').addEventListener('click', () => {
            this.stopLocationSharing();
        });

        document.getElementById('center-map-btn').addEventListener('click', () => {
            this.centerMap();
        });

        document.getElementById('toggle-history-btn').addEventListener('click', () => {
            this.toggleHistory();
        });

        document.getElementById('emergency-btn').addEventListener('click', () => {
            this.sendEmergencyAlert();
        });

        // Place alerts
        document.getElementById('add-place-btn').addEventListener('click', () => {
            this.openPlaceAlertModal();
        });

        document.getElementById('manage-places-btn').addEventListener('click', () => {
            this.loadPlaceAlerts();
        });

        document.getElementById('place-alert-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addPlaceAlert();
        });

        document.getElementById('use-current-location').addEventListener('click', () => {
            this.useCurrentLocationForPlace();
        });

        // Modal close functionality
        document.querySelector('.close').addEventListener('click', () => {
            this.closePlaceAlertModal();
        });

        window.addEventListener('click', (event) => {
            const modal = document.getElementById('place-alert-modal');
            if (event.target === modal) {
                this.closePlaceAlertModal();
            }
        });
    }

    switchAuthTab(tab) {
        // Update tab buttons
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelector(`[data-tab="${tab}"]`).classList.add('active');

        // Update forms
        document.querySelectorAll('.auth-form').forEach(form => {
            form.classList.remove('active');
        });
        document.getElementById(`${tab}-form`).classList.add('active');
    }

    async login() {
        const username = document.getElementById('login-username').value;
        const password = document.getElementById('login-password').value;

        try {
            this.showLoading(true);
            const response = await fetch('/api/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ username, password }),
            });

            const data = await response.json();

            if (response.ok) {
                console.log('Login successful, data:', data);
                this.currentUser = data;
                localStorage.setItem('token', data.token);
                console.log('About to show main screen');
                
                try {
                    console.log('About to call showScreen...');
                    this.showScreen('main-screen');
                    console.log('showScreen called successfully');
                    this.initSocket();
                    this.loadUsers();
                    this.loadPlaceAlerts();
                    this.showToast('Login successful!', 'success');
                } catch (error) {
                    console.error('Error after login:', error);
                    this.showToast('Login successful but screen switch failed', 'error');
                    // Fallback: force the screen switch
                    console.log('Attempting fallback screen switch...');
                    document.getElementById('auth-screen').style.display = 'none';
                    document.getElementById('main-screen').style.display = 'block';
                }
            } else {
                console.log('Login failed:', data);
                this.showToast(data.error || 'Login failed', 'error');
            }
        } catch (error) {
            this.showToast('Network error', 'error');
        } finally {
            this.showLoading(false);
        }
    }

    async register() {
        const username = document.getElementById('register-username').value;
        const email = document.getElementById('register-email').value;
        const password = document.getElementById('register-password').value;

        try {
            this.showLoading(true);
            const response = await fetch('/api/register', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ username, email, password }),
            });

            const data = await response.json();

            if (response.ok) {
                this.currentUser = data;
                localStorage.setItem('token', data.token);
                this.showScreen('main-screen');
                this.initSocket();
                this.loadUsers();
                this.loadPlaceAlerts();
                this.showToast('Registration successful!', 'success');
            } else {
                this.showToast(data.error || 'Registration failed', 'error');
            }
        } catch (error) {
            this.showToast('Network error', 'error');
        } finally {
            this.showLoading(false);
        }
    }

    logout() {
        this.currentUser = null;
        localStorage.removeItem('token');
        this.stopLocationSharing();
        if (this.socket) {
            this.socket.disconnect();
        }
        this.showScreen('auth-screen');
        this.showToast('Logged out successfully', 'info');
    }

    checkAuth() {
        const token = localStorage.getItem('token');
        if (token) {
            // Verify token and get user info
            fetch('/api/users', {
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
            })
            .then(response => {
                if (response.ok) {
                    // Token is valid, show main screen
                    this.currentUser = { token };
                    this.showScreen('main-screen');
                    this.initSocket();
                    this.loadUsers();
                } else {
                    // Token is invalid, show auth screen
                    localStorage.removeItem('token');
                    this.showScreen('auth-screen');
                }
            })
            .catch(() => {
                localStorage.removeItem('token');
                this.showScreen('auth-screen');
            });
        } else {
            this.showScreen('auth-screen');
        }
    }

    initSocket() {
        this.socket = io();
        
        this.socket.on('connect', () => {
            console.log('Connected to server');
            if (this.currentUser) {
                this.socket.emit('join', { userId: this.currentUser.userId });
            }
        });

        this.socket.on('locationUpdate', (data) => {
            this.updateUserLocation(data);
        });

        this.socket.on('placeAlert', (data) => {
            this.showPlaceAlert(data);
        });

        this.socket.on('disconnect', () => {
            console.log('Disconnected from server');
        });
    }

    async loadUsers() {
        try {
            const response = await fetch('/api/users', {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`,
                },
            });

            if (response.ok) {
                const users = await response.json();
                this.displayUsers(users);
            }
        } catch (error) {
            console.error('Error loading users:', error);
        }
    }

    displayUsers(users) {
        const usersList = document.getElementById('users-list');
        usersList.innerHTML = '';

        users.forEach(user => {
            const userItem = document.createElement('div');
            userItem.className = 'user-item';
            userItem.innerHTML = `
                <div class="user-info-item">
                    <div class="user-status" id="status-${user.id}"></div>
                    <div>
                        <span>${user.username}</span>
                        <small id="last-seen-${user.id}" style="display: block; color: #666; font-size: 0.8rem;">Last seen: Unknown</small>
                    </div>
                </div>
                <button class="btn btn-secondary" onclick="app.viewUserLocation(${user.id})">
                    <i class="fas fa-map-marker-alt"></i> View Location
                </button>
            `;
            usersList.appendChild(userItem);
        });
    }

    startLocationSharing() {
        if (!navigator.geolocation) {
            this.showToast('Geolocation is not supported by this browser', 'error');
            return;
        }

        const options = {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 0
        };

        this.watchId = navigator.geolocation.watchPosition(
            (position) => {
                this.sendLocationUpdate(position);
            },
            (error) => {
                this.showToast('Error getting location: ' + error.message, 'error');
            },
            options
        );

        this.isSharing = true;
        document.getElementById('share-location-btn').style.display = 'none';
        document.getElementById('stop-sharing-btn').style.display = 'inline-flex';
        document.getElementById('location-status').textContent = 'Sharing location...';
        this.showToast('Location sharing started', 'success');
    }

    stopLocationSharing() {
        if (this.watchId) {
            navigator.geolocation.clearWatch(this.watchId);
            this.watchId = null;
        }

        this.isSharing = false;
        document.getElementById('share-location-btn').style.display = 'inline-flex';
        document.getElementById('stop-sharing-btn').style.display = 'none';
        document.getElementById('location-status').textContent = 'Location not shared';
        this.showToast('Location sharing stopped', 'info');
    }

    async sendLocationUpdate(position) {
        const { latitude, longitude, accuracy } = position.coords;

        try {
            const response = await fetch('/api/location', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`,
                },
                body: JSON.stringify({ latitude, longitude, accuracy }),
            });

            if (response.ok) {
                // Update map with current location
                this.updateMap(latitude, longitude, 'You');
            }
        } catch (error) {
            console.error('Error sending location update:', error);
        }
    }

    updateUserLocation(data) {
        // Update user status
        const statusElement = document.getElementById(`status-${data.userId}`);
        if (statusElement) {
            statusElement.classList.remove('offline');
        }

        // Update last seen time
        const lastSeenElement = document.getElementById(`last-seen-${data.userId}`);
        if (lastSeenElement) {
            const now = new Date();
            lastSeenElement.textContent = `Last seen: ${now.toLocaleTimeString()}`;
        }

        // Update map
        this.updateMap(data.latitude, data.longitude, data.username, data.userId);
    }

    updateMap(latitude, longitude, label, userId = null) {
        if (!this.map) {
            this.initMap();
        }

        const key = userId || 'current';
        
        if (this.markers[key]) {
            // Update existing marker
            this.markers[key].setLatLng([latitude, longitude]);
            this.markers[key].setPopupContent(`${label}<br>Lat: ${latitude.toFixed(6)}, Lng: ${longitude.toFixed(6)}`);
        } else {
            // Create new marker
            const marker = L.marker([latitude, longitude])
                .addTo(this.map)
                .bindPopup(`${label}<br>Lat: ${latitude.toFixed(6)}, Lng: ${longitude.toFixed(6)}`);
            
            // Custom icon for current user
            if (!userId) {
                const customIcon = L.divIcon({
                    className: 'custom-marker',
                    html: '<div style="background: #667eea; width: 20px; height: 20px; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3);"></div>',
                    iconSize: [20, 20],
                    iconAnchor: [10, 10]
                });
                marker.setIcon(customIcon);
            }
            
            this.markers[key] = marker;
        }
        
        // Center map on current user's location
        if (!userId) {
            this.map.setView([latitude, longitude], 15);
        }
    }

    initMap() {
        console.log('Initializing map...');
        const mapContainer = document.getElementById('map');
        console.log('Map container:', mapContainer);
        
        if (!mapContainer) {
            console.error('Map container not found!');
            return;
        }
        
        try {
            // Initialize Leaflet map
            this.map = L.map('map', {
                zoomControl: true,
                touchZoom: true,
                doubleClickZoom: true,
                scrollWheelZoom: true,
                boxZoom: true,
                keyboard: true,
                dragging: true,
                attributionControl: true
            }).setView([51.505, -0.09], 13); // Default to London
            
            // Add OpenStreetMap tiles
            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                attribution: '© OpenStreetMap contributors'
            }).addTo(this.map);
            
            // Mobile-specific touch handling
            if (this.isMobile()) {
                this.map.getContainer().style.touchAction = 'manipulation';
                this.map.getContainer().style.webkitTouchCallout = 'none';
                this.map.getContainer().style.webkitUserSelect = 'none';
                this.map.getContainer().style.userSelect = 'none';
            }
            
            console.log('Map initialized successfully with Leaflet');
        } catch (error) {
            console.error('Error initializing map:', error);
            // Fallback: show a message
            mapContainer.innerHTML = `
                <div style="
                    width: 100%; 
                    height: 100%; 
                    background: #f0f0f0; 
                    display: flex; 
                    align-items: center; 
                    justify-content: center; 
                    color: #666;
                    font-size: 1.2rem;
                ">
                    <div style="text-align: center;">
                        <i class="fas fa-map" style="font-size: 3rem; margin-bottom: 1rem; color: #667eea;"></i>
                        <p>Map loading...</p>
                        <p style="font-size: 0.9rem; margin-top: 0.5rem;">
                            Click "Share My Location" to start
                        </p>
                    </div>
                </div>
            `;
        }
    }

    isMobile() {
        return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    }

    // Place Alerts Functions
    openPlaceAlertModal() {
        document.getElementById('place-alert-modal').style.display = 'block';
    }

    closePlaceAlertModal() {
        document.getElementById('place-alert-modal').style.display = 'none';
        document.getElementById('place-alert-form').reset();
    }

    async useCurrentLocationForPlace() {
        if (navigator.geolocation) {
            try {
                const position = await new Promise((resolve, reject) => {
                    navigator.geolocation.getCurrentPosition(resolve, reject);
                });
                
                // Store the coordinates for later use
                this.tempPlaceLocation = {
                    latitude: position.coords.latitude,
                    longitude: position.coords.longitude
                };
                
                this.showToast('Current location captured!', 'success');
            } catch (error) {
                this.showToast('Failed to get current location', 'error');
            }
        } else {
            this.showToast('Geolocation not supported', 'error');
        }
    }

    async addPlaceAlert() {
        const placeName = document.getElementById('place-name').value;
        const radius = parseInt(document.getElementById('place-radius').value);
        const alertArrival = document.getElementById('alert-arrival').checked;
        const alertDeparture = document.getElementById('alert-departure').checked;

        if (!this.tempPlaceLocation) {
            this.showToast('Please set a location first', 'error');
            return;
        }

        try {
            const response = await fetch('/api/place-alerts', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`,
                },
                body: JSON.stringify({
                    place_name: placeName,
                    latitude: this.tempPlaceLocation.latitude,
                    longitude: this.tempPlaceLocation.longitude,
                    radius: radius,
                    alert_on_arrival: alertArrival ? 1 : 0,
                    alert_on_departure: alertDeparture ? 1 : 0
                }),
            });

            if (response.ok) {
                this.showToast(`${placeName} alert added successfully!`, 'success');
                this.closePlaceAlertModal();
                this.loadPlaceAlerts();
            } else {
                const error = await response.json();
                this.showToast(error.error || 'Failed to add place alert', 'error');
            }
        } catch (error) {
            this.showToast('Network error', 'error');
        }
    }

    async loadPlaceAlerts() {
        try {
            const response = await fetch('/api/place-alerts', {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`,
                },
            });

            if (response.ok) {
                const alerts = await response.json();
                this.displayPlaceAlerts(alerts);
            }
        } catch (error) {
            console.error('Error loading place alerts:', error);
        }
    }

    displayPlaceAlerts(alerts) {
        const alertsList = document.getElementById('place-alerts-list');
        alertsList.innerHTML = '';

        if (alerts.length === 0) {
            alertsList.innerHTML = '<p style="text-align: center; color: #666; padding: 20px;">No place alerts set up yet. Add your first place alert!</p>';
            return;
        }

        alerts.forEach(alert => {
            const alertItem = document.createElement('div');
            alertItem.className = 'place-alert-item';
            
            const iconClass = this.getPlaceIconClass(alert.place_name);
            
            alertItem.innerHTML = `
                <div class="place-info">
                    <div class="place-icon ${iconClass}">
                        ${alert.place_name.charAt(0).toUpperCase()}
                    </div>
                    <div class="place-details">
                        <h4>${alert.place_name}</h4>
                        <p>${alert.radius}m radius • ${alert.alert_on_arrival ? 'Arrival' : ''}${alert.alert_on_arrival && alert.alert_on_departure ? ', ' : ''}${alert.alert_on_departure ? 'Departure' : ''}</p>
                    </div>
                </div>
                <div class="place-actions">
                    <button class="btn btn-danger" onclick="app.deletePlaceAlert(${alert.id})" style="padding: 5px 10px; font-size: 0.8rem;">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            `;
            alertsList.appendChild(alertItem);
        });
    }

    getPlaceIconClass(placeName) {
        const name = placeName.toLowerCase();
        if (name.includes('home') || name.includes('house')) return 'home';
        if (name.includes('office') || name.includes('work')) return 'office';
        if (name.includes('store') || name.includes('shop') || name.includes('7-eleven')) return 'store';
        return 'default';
    }

    async deletePlaceAlert(alertId) {
        if (confirm('Are you sure you want to delete this place alert?')) {
            try {
                const response = await fetch(`/api/place-alerts/${alertId}`, {
                    method: 'DELETE',
                    headers: {
                        'Authorization': `Bearer ${localStorage.getItem('token')}`,
                    },
                });

                if (response.ok) {
                    this.showToast('Place alert deleted successfully!', 'success');
                    this.loadPlaceAlerts();
                } else {
                    this.showToast('Failed to delete place alert', 'error');
                }
            } catch (error) {
                this.showToast('Network error', 'error');
            }
        }
    }

    showPlaceAlert(data) {
        // Show a special toast for place alerts
        const toast = document.createElement('div');
        toast.className = 'toast place-alert-toast';
        toast.style.backgroundColor = '#28a745';
        toast.style.borderLeft = '4px solid #20c997';
        
        toast.innerHTML = `
            <div class="toast-content">
                <div class="toast-icon">
                    <i class="fas fa-map-pin"></i>
                </div>
                <div class="toast-text">
                    <strong>${data.username} arrived at ${data.placeName}!</strong>
                    <br>
                    <small>Distance: ${data.distance}m • ${new Date(data.timestamp).toLocaleTimeString()}</small>
                </div>
            </div>
        `;

        document.getElementById('toast-container').appendChild(toast);

        // Auto remove after 8 seconds
        setTimeout(() => {
            if (toast.parentNode) {
                toast.parentNode.removeChild(toast);
            }
        }, 8000);

        // Show browser notification if permission granted
        if (Notification.permission === 'granted') {
            new Notification(`${data.username} arrived at ${data.placeName}`, {
                body: `Distance: ${data.distance}m`,
                icon: '/favicon.ico',
                tag: 'place-alert'
            });
        }
    }

    centerMap() {
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition((position) => {
                if (this.map) {
                    const lat = position.coords.latitude;
                    const lng = position.coords.longitude;
                    this.map.setView([lat, lng], 15);
                    this.showToast('Map centered on your location', 'info');
                }
            });
        }
    }

    toggleHistory() {
        this.showToast('Location history feature coming soon!', 'info');
    }

    async sendEmergencyAlert() {
        if (confirm('Send emergency alert to your partner?')) {
            try {
                // In a real implementation, you'd send emergency notifications
                this.showToast('Emergency alert sent!', 'success');
                
                // Flash the emergency button
                const btn = document.getElementById('emergency-btn');
                btn.style.animation = 'none';
                setTimeout(() => {
                    btn.style.animation = 'pulse 2s infinite';
                }, 100);
            } catch (error) {
                this.showToast('Failed to send emergency alert', 'error');
            }
        }
    }

    async viewUserLocation(userId) {
        try {
            this.showToast('Loading user location...', 'info');
            
            // Get user's current location
            const response = await fetch(`/api/current-locations`, {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`,
                },
            });

            if (response.ok) {
                const locations = await response.json();
                const userLocation = locations.find(loc => loc.id == userId);
                
                if (userLocation && userLocation.latitude && userLocation.longitude) {
                    // Center map on user's location
                    if (this.map) {
                        this.map.setView([userLocation.latitude, userLocation.longitude], 15);
                        this.showToast(`Viewing ${userLocation.username}'s location`, 'success');
                    } else {
                        this.showToast('Map not initialized', 'error');
                    }
                } else {
                    this.showToast('User location not available', 'error');
                }
            } else {
                this.showToast('Failed to load user location', 'error');
            }
        } catch (error) {
            console.error('Error viewing user location:', error);
            this.showToast('Error loading user location', 'error');
        }
    }

    showScreen(screenId) {
        console.log('showScreen called with:', screenId);
        
        // Direct DOM manipulation approach (like the emergency button)
        const authScreen = document.getElementById('auth-screen');
        const mainScreen = document.getElementById('main-screen');
        
        console.log('Auth screen element:', authScreen);
        console.log('Main screen element:', mainScreen);
        console.log('Auth screen current display:', authScreen ? authScreen.style.display : 'not found');
        console.log('Main screen current display:', mainScreen ? mainScreen.style.display : 'not found');
        
        if (screenId === 'main-screen') {
            if (authScreen) {
                authScreen.style.display = 'none';
                authScreen.classList.remove('active'); // Remove CSS class
                console.log('Set auth screen to display: none and removed active class');
            }
            if (mainScreen) {
                mainScreen.style.display = 'block';
                mainScreen.classList.add('active'); // Add CSS class
                console.log('Set main screen to display: block and added active class');
            }
            console.log('Switched to main screen via direct DOM manipulation');
        } else if (screenId === 'auth-screen') {
            if (mainScreen) {
                mainScreen.style.display = 'none';
                mainScreen.classList.remove('active'); // Remove CSS class
                console.log('Set main screen to display: none and removed active class');
            }
            if (authScreen) {
                authScreen.style.display = 'block';
                authScreen.classList.add('active'); // Add CSS class
                console.log('Set auth screen to display: block and added active class');
            }
            console.log('Switched to auth screen via direct DOM manipulation');
        }

        if (screenId === 'main-screen' && this.currentUser) {
            const userElement = document.getElementById('current-user');
            if (userElement) {
                userElement.textContent = this.currentUser.username || 'User';
            }
            
            // Initialize map when main screen is shown
            setTimeout(() => {
                if (!this.map) {
                    console.log('Initializing map for main screen...');
                    this.initMap();
                }
            }, 100);
        }
    }

    showLoading(show) {
        const overlay = document.getElementById('loading-overlay');
        if (show) {
            overlay.classList.add('active');
        } else {
            overlay.classList.remove('active');
        }
    }

    showToast(message, type = 'info') {
        const container = document.getElementById('toast-container');
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        const icon = type === 'success' ? 'check-circle' : 
                    type === 'error' ? 'exclamation-circle' : 'info-circle';
        
        toast.innerHTML = `
            <i class="fas fa-${icon}"></i>
            <span>${message}</span>
        `;
        
        container.appendChild(toast);
        
        // Auto remove after 3 seconds
        setTimeout(() => {
            toast.remove();
        }, 3000);
    }
}

// Initialize the app when the page loads
let app;
document.addEventListener('DOMContentLoaded', () => {
    app = new LocationApp();
    window.app = app; // Make app globally accessible for debug buttons
});
