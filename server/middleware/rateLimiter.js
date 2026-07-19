'use strict';

const rateLimit = require('express-rate-limit');

/**
 * rateLimiter — 10 requests per 15 minutes per IP.
 * Applied to all /api/* routes.
 */
const rateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10,
  standardHeaders: true,   // Return rate limit info in `RateLimit-*` headers
  legacyHeaders: false,     // Disable `X-RateLimit-*` headers

  // Always return JSON — never HTML
  handler: (_req, res) => {
    res.status(429).json({
      success: false,
      error: 'Too many requests. You may make up to 10 requests per 15 minutes.',
    });
  },

  // Key by IP (default) — safe for Cloud Run behind a load balancer
  // if you need to trust X-Forwarded-For, add: app.set('trust proxy', 1)
  keyGenerator: (req) => req.ip,

  skip: (_req) => process.env.NODE_ENV === 'test',
});

module.exports = { rateLimiter };
