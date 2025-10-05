const express = require('express');
const router = express.Router();
const healthRoutes = require('./health');
const databaseRoutes = require('./database');
const apiRoutes = require('./api');

/**
 * @swagger
 * /:
 *   get:
 *     summary: Root endpoint
 *     description: Returns API information and available endpoints
 *     tags: [General]
 *     responses:
 *       200:
 *         description: API information
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: TCG Tournament API Server
 *                 version:
 *                   type: string
 *                   example: 1.0.0
 *                 documentation:
 *                   type: string
 *                   example: /api-docs
 *                 health:
 *                   type: string
 *                   example: /health
 */
router.get('/', (req, res) => {
  res.json({
    message: 'TCG Tournament API Server',
    version: '1.0.0',
    documentation: '/api-docs',
    endpoints: {
      api: '/api',
      health: '/health',
      database: '/database/test'
    }
  });
});

// Register route modules
router.use(healthRoutes);
router.use(databaseRoutes);
router.use('/api', apiRoutes);

module.exports = router;
