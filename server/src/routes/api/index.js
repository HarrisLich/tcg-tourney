/**
 * API Routes Index
 */

const express = require('express');
const router = express.Router();

// Import all API route modules
const authRoutes = require('./auth');
const participantsRoutes = require('./participants');
const tournamentsRoutes = require('./tournaments');
const stagesRoutes = require('./stages');
const matchesRoutes = require('./matches');
const standingsRoutes = require('./standings');

/**
 * @swagger
 * /api:
 *   get:
 *     summary: API root endpoint
 *     tags: [General]
 *     responses:
 *       200:
 *         description: API information
 */
router.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'TCG Tournament API',
    version: '1.0.0',
    endpoints: {
      auth: '/api/auth',
      participants: '/api/participants',
      tournaments: '/api/tournaments',
      stages: '/api/stages',
      matches: '/api/matches',
      standings: '/api/standings'
    },
    documentation: '/api-docs'
  });
});

// Register route modules
router.use('/auth', authRoutes);
router.use('/participants', participantsRoutes);
router.use('/tournaments', tournamentsRoutes);
router.use('/stages', stagesRoutes);
router.use('/matches', matchesRoutes);
router.use('/standings', standingsRoutes);

module.exports = router;
