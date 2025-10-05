const express = require('express');
const router = express.Router();
const { testConnection } = require('../database/supabase');

/**
 * @swagger
 * /database/test:
 *   get:
 *     summary: Test database connection
 *     description: Verifies that the Supabase database connection is working properly
 *     tags: [Database]
 *     responses:
 *       200:
 *         description: Database connection successful
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 timestamp:
 *                   type: string
 *       500:
 *         description: Database connection failed
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 error:
 *                   type: string
 *                 timestamp:
 *                   type: string
 */
router.get('/database/test', async (req, res) => {
  try {
    const result = await testConnection();

    if (result.success) {
      res.status(200).json({
        ...result,
        timestamp: new Date().toISOString()
      });
    } else {
      res.status(500).json({
        ...result,
        timestamp: new Date().toISOString()
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

module.exports = router;
