const seedAdmin = require('./utils/seedAdmin');
require('dotenv').config();
const path    = require('path');
const http    = require('http');
const express = require('express');
const cors    = require('cors');
const morgan  = require('morgan');
const helmet  = require('helmet');
const mongoose = require('mongoose');

let initWebSocket = () => console.log('[WS] websocket module not found — skipping');
try {
  const ws = require('./utils/websocket');
  if (ws.initWebSocket) initWebSocket = ws.initWebSocket;
} catch (e) { console.warn('[WS] Could not load websocket module:', e.message); }

const authRoutes          = require('./routes/auth');
const songRoutes          = require('./routes/songs');
const artistRoutes        = require('./routes/artists');
const libraryRoutes       = require('./routes/library');
const playlistRoutes      = require('./routes/playlists');
const playbackRoutes      = require('./routes/playback');
const albumRoutes         = require('./routes/albums');
const collaborativeRoutes = require('./routes/collaborative');
const adminRoutes         = require('./routes/admin');

const app    = express();
const server = http.createServer(app); // ← use http.Server for WS
const PORT   = process.env.PORT || 3000;

const corsOrigin = process.env.CORS_ORIGIN || '*';
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc:  ["'self'"],
      scriptSrc:   ["'self'"],
      styleSrc:    ["'self'", "https://fonts.googleapis.com", "'unsafe-inline'"],
      fontSrc:     ["'self'", "https://fonts.gstatic.com", "data:"],
      imgSrc:      ["'self'", "data:", "blob:", "https:"],
      connectSrc:  ["'self'", "ws:", "wss:", "https://res.cloudinary.com", "https://api.cloudinary.com"],
      mediaSrc:    ["'self'", "blob:", "https://res.cloudinary.com"],
      workerSrc:   ["'self'", "blob:"],
      objectSrc:   ["'none'"],
    },
  },
  crossOriginEmbedderPolicy: false,
}));
app.use(cors({
  origin: corsOrigin === '*' ? true : corsOrigin.split(',').map(i => i.trim()),
  credentials: true,
}));
app.use(express.json({ limit: '1mb' }));
app.use(morgan('dev'));

app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.use('/api/auth',          authRoutes);
app.use('/api/songs',         songRoutes);
app.use('/api/artists',       artistRoutes);
app.use('/api/library',       libraryRoutes);
app.use('/api/playlists',     playlistRoutes);
app.use('/api/playback',      playbackRoutes);
app.use('/api/albums',        albumRoutes);
app.use('/api/collaborative', collaborativeRoutes);
app.use('/api/admin',         adminRoutes);

app.get('/api/health', (_req, res) => {
  res.json({
    status:    'ok',
    dbState:   mongoose.connection.readyState,
    uptimeSec: Math.round(process.uptime()),
    ws:        'active',
  });
});

app.use('/api', (err, _req, res, _next) => {
  console.error('Unhandled API error:', err);
  return res.status(500).json({ code: 'INTERNAL_ERROR', message: 'An unexpected server error occurred.' });
});

app.use(express.static(path.join(__dirname, 'public')));
app.get('*', (_req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

const connectMongo = async () => {
  try {
    if (!process.env.MONGODB_URI)  throw new Error('MONGODB_URI is missing.');
    if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 16) throw new Error('JWT_SECRET must be 16+ chars.');

    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Pre-register all models so populate() works across all routes
require('./models/Song');
require('./models/User');
require('./models/Album');
require('./models/Playlist');
require('./models/CollaborativePlaylist');
await seedAdmin();

    // Start HTTP server then attach WebSocket
    server.listen(PORT, () => {
      console.log(`Server listening at http://localhost:${PORT}`);
      initWebSocket(server); // ← attach WS to same HTTP server
    });
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
};

connectMongo();