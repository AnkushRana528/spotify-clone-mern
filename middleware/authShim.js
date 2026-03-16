// ─────────────────────────────────────────────────────────────
// middleware/auth-shim.js  — add this to middleware/ folder
// This re-exports your auth middleware with ALL common names
// so any route file works regardless of which name it uses
// ─────────────────────────────────────────────────────────────
const { authRequired, requireRole } = require('./auth');

module.exports = {
  // Your actual exports
  authRequired,
  requireRole,

  // Common aliases — all point to the same functions
  authenticate:    authRequired,
  protect:         authRequired,
  auth:            authRequired,
  verifyToken:     authRequired,
  requireAuth:     authRequired,
  authMiddleware:  authRequired,
};