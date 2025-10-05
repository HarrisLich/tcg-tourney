/**
 * Standings API Routes
 */

const express = require('express');
const router = express.Router();
const { getTournamentOrchestrator } = require('../../services');

/**
 * @swagger
 * /api/standings/stage/{stageId}:
 *   get:
 *     summary: Get standings for a stage
 *     tags: [Standings]
 *     parameters:
 *       - in: path
 *         name: stageId
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: group_id
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Stage standings
 */
router.get('/stage/:stageId', async (req, res) => {
  try {
    const orchestrator = getTournamentOrchestrator();
    const groupId = req.query.group_id || null;
    const standings = await orchestrator.standings.getByStage(req.params.stageId, groupId);

    res.json({
      success: true,
      data: standings,
      count: standings.length
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * @swagger
 * /api/standings/stage/{stageId}/calculate:
 *   post:
 *     summary: Calculate/recalculate standings for a stage
 *     tags: [Standings]
 *     parameters:
 *       - in: path
 *         name: stageId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Standings calculated
 */
router.post('/stage/:stageId/calculate', async (req, res) => {
  try {
    const orchestrator = getTournamentOrchestrator();
    const standings = await orchestrator.standings.calculateStandings(req.params.stageId);

    res.json({
      success: true,
      data: standings,
      count: standings.length,
      message: 'Standings calculated successfully'
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * @swagger
 * /api/standings/stage/{stageId}/top/{count}:
 *   get:
 *     summary: Get top N participants
 *     tags: [Standings]
 *     parameters:
 *       - in: path
 *         name: stageId
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: count
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Top participants
 */
router.get('/stage/:stageId/top/:count', async (req, res) => {
  try {
    const orchestrator = getTournamentOrchestrator();
    const count = parseInt(req.params.count);
    const standings = await orchestrator.standings.getTopN(req.params.stageId, count);

    res.json({
      success: true,
      data: standings,
      count: standings.length
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * @swagger
 * /api/standings/stage/{stageId}/advancing:
 *   get:
 *     summary: Get participants advancing to next stage
 *     tags: [Standings]
 *     parameters:
 *       - in: path
 *         name: stageId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Advancing participants
 */
router.get('/stage/:stageId/advancing', async (req, res) => {
  try {
    const orchestrator = getTournamentOrchestrator();
    const standings = await orchestrator.standings.getAdvancing(req.params.stageId);

    res.json({
      success: true,
      data: standings,
      count: standings.length
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * @swagger
 * /api/standings/tournament/{tournamentId}/final:
 *   get:
 *     summary: Get final tournament rankings
 *     tags: [Standings]
 *     parameters:
 *       - in: path
 *         name: tournamentId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Final rankings
 */
router.get('/tournament/:tournamentId/final', async (req, res) => {
  try {
    const orchestrator = getTournamentOrchestrator();
    const standings = await orchestrator.standings.getFinalRankings(req.params.tournamentId);

    res.json({
      success: true,
      data: standings,
      count: standings.length
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

module.exports = router;
