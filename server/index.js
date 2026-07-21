'use strict';

// Load environment variables from server/.env
// Must be called before any other code that reads process.env
require('dotenv').config({ path: require('path').join(__dirname, '.env') });

const express = require('express');
const helmet = require('helmet');
const cors = require('cors');

const { rateLimiter } = require('./middleware/rateLimiter');
const apiRouter = require('./routes/api');

// ─── App ──────────────────────────────────────────────────────────────────────
const app = express();
const PORT = parseInt(process.env.PORT || '3001', 10);
const IS_PROD = process.env.NODE_ENV === 'production';

// ─── Security headers (helmet) ────────────────────────────────────────────────
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:'],
        connectSrc: ["'self'"],
        fontSrc: ["'self'", 'https://fonts.gstatic.com'],
        objectSrc: ["'none'"],
        upgradeInsecureRequests: IS_PROD ? [] : null,
      },
    },
    // Already set in nginx, but defence-in-depth:
    frameguard: { action: 'deny' },
    noSniff: true,
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  })
);

// ─── CORS ─────────────────────────────────────────────────────────────────────
const allowedOrigins = IS_PROD
  ? [process.env.PRODUCTION_ORIGIN].filter(Boolean)
  : ['http://localhost:5173', 'http://127.0.0.1:5173'];

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (curl, server-to-server, same-origin)
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error(`CORS policy: origin '${origin}' not allowed`));
      }
    },
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'X-File-Name'],
    credentials: false,
  })
);

// ─── Body parsing ─────────────────────────────────────────────────────────────
// JSON — 10 kb limit (form data, never raw file contents)
app.use(express.json({ limit: '10kb' }));
// Plain text — for /api/upload (CSV / JSON file contents)
app.use(express.text({ limit: '512kb', type: 'text/plain' }));

// ─── Rate limiting ────────────────────────────────────────────────────────────
app.use('/api', rateLimiter);

// ─── Routes ───────────────────────────────────────────────────────────────────
app.use('/api', apiRouter);

// ─── Health check ─────────────────────────────────────────────────────────────
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', env: process.env.NODE_ENV });
});

// —— Serve React frontend ——
const path = require('path');
app.use(express.static(path.join(__dirname, '../client/dist')));

app.get('*', (req, res, next) => {
  // Let unmatched /api routes still hit the 404 JSON handler
  if (req.path.startsWith('/api')) return next();
  res.sendFile(path.join(__dirname, '../client/dist/index.html'));
});

// ─── 404 handler ─────────────────────────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({ success: false, error: 'Not found' });
});

// ─── Global error handler ─────────────────────────────────────────────────────
// NEVER leak stack traces or env var values in responses
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  // Log internally (safe — not sent to client)
  console.error('[Server Error]', err.message);

  // CORS errors get a 403
  if (err.message && err.message.startsWith('CORS policy')) {
    return res.status(403).json({ success: false, error: 'Forbidden' });
  }

  // Rate limit exceeded (express-rate-limit handles this, but belt-and-suspenders)
  if (err.status === 429) {
    return res.status(429).json({ success: false, error: 'Too many requests. Please wait.' });
  }

  // Generic 500 — no internal details exposed
  res.status(err.status || 500).json({
    success: false,
    error: IS_PROD ? 'An internal error occurred.' : err.message,
  });
});

// ─── Start ────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`[StadiumGuide] Server running on port ${PORT} (${process.env.NODE_ENV})`);
  // Explicitly confirm the API key is loaded — but never log its value
  if (!process.env.GEMINI_API_KEY) {
    console.warn('[StadiumGuide] WARNING: GEMINI_API_KEY is not set — using stub responses');
  }
});

module.exports = app; // exported for testing
