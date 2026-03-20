const express    = require('express');
const http       = require('http');
const { Server } = require('socket.io');
const cors       = require('cors');
const cookieParser = require('cookie-parser');
const helmet     = require('helmet');
const morgan     = require('morgan');
const rateLimit  = require('express-rate-limit');
const path       = require('path');
const dotenv     = require('dotenv');

dotenv.config();

const connectDB          = require('./config/db');
const { initSocket }     = require('./socket/index');
const { createSuperAdmin } = require('./utils/seed');

const authRoutes    = require('./routes/auth');
const userRoutes    = require('./routes/users');
const postRoutes    = require('./routes/posts');
const storyRoutes   = require('./routes/stories');
const reelRoutes    = require('./routes/reels');
const videoRoutes   = require('./routes/videos');   // GridFS video streaming
const messageRoutes = require('./routes/messages');
const notifRoutes   = require('./routes/notifications');
const adminRoutes   = require('./routes/admin');
const adRoutes      = require('./routes/ads');
const reportRoutes  = require('./routes/reports');

const app    = express();
const server = http.createServer(app);

// Increase server timeout for large video uploads
server.timeout = 10 * 60 * 1000; // 10 minutes
server.keepAliveTimeout = 10 * 60 * 1000;

// ── Socket.io ─────────────────────────────────────────────
const io = new Server(server, {
  cors: { origin: process.env.CLIENT_URL || '*', credentials: true },
  maxHttpBufferSize: 10 * 1024 * 1024,
});
initSocket(io);

// ── DB ────────────────────────────────────────────────────
connectDB().then(() => createSuperAdmin());

// ── Security ──────────────────────────────────────────────
app.set('trust proxy', 1);
app.use(helmet({ contentSecurityPolicy: false }));

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV !== 'production',
});
app.use('/api/', limiter);

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 50,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV !== 'production',
  message: { success: false, message: 'Too many attempts. Please wait 15 minutes.' },
});
app.use('/api/auth/', authLimiter);

// ── Middleware ─────────────────────────────────────────────
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));
app.use(cookieParser());

// Extended timeout for upload routes
const extendTimeout = (minutes) => (req, res, next) => {
  const ms = minutes * 60 * 1000;
  req.setTimeout(ms);
  res.setTimeout(ms);
  next();
};

const allowedOrigins = [
  process.env.CLIENT_URL || 'http://localhost:5173',
  'http://localhost:3000',
  'http://localhost:5000',
];
app.use(cors({
  origin: (origin, cb) => {
    if (!origin || allowedOrigins.includes(origin) || process.env.NODE_ENV !== 'production') {
      cb(null, true);
    } else {
      cb(new Error('CORS blocked'));
    }
  },
  credentials: true,
}));

if (process.env.NODE_ENV === 'development') app.use(morgan('dev'));
app.use((req, _, next) => { req.io = io; next(); });

// ── API Routes ─────────────────────────────────────────────
app.use('/api/auth',          authRoutes);
app.use('/api/users',         userRoutes);
app.use('/api/posts',         extendTimeout(8), postRoutes);
app.use('/api/stories',       extendTimeout(8), storyRoutes);
app.use('/api/reels',         extendTimeout(10), reelRoutes); // longer for video upload
app.use('/api/videos',        videoRoutes);  // GridFS video streaming — no auth needed for GET
app.use('/api/messages',      messageRoutes);
app.use('/api/notifications', notifRoutes);
app.use('/api/admin',         adminRoutes);
app.use('/api/ads',           adRoutes);
app.use('/api/reports',       reportRoutes);

app.get('/api/health', (_, res) =>
  res.json({ status: 'OK', app: 'MrDevilEx Social', time: new Date() })
);

// ── Serve React Build ──────────────────────────────────────
if (process.env.NODE_ENV === 'production') {
  const clientBuild = path.join(__dirname, '..', 'client', 'dist');
  app.use(express.static(clientBuild));
  app.get('*', (_, res) => res.sendFile(path.join(clientBuild, 'index.html')));
}

// ── Error Handler ──────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('Error:', err.message);
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ success: false, message: 'File too large. Max: 200MB for video' });
  }
  if (err.code === 'LIMIT_UNEXPECTED_FILE') {
    return res.status(400).json({ success: false, message: 'Unexpected file field' });
  }
  if (err.message?.includes('Only video files')) {
    return res.status(400).json({ success: false, message: err.message });
  }
  res.status(err.statusCode || 500).json({
    success: false,
    message: err.message || 'Internal Server Error',
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`\nMrDevilEx Social -> http://localhost:${PORT}`);
  console.log(`Mode: ${process.env.NODE_ENV || 'development'}\n`);
});
