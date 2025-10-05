/**
 * Match API Routes
 */

const express = require('express');
const router = express.Router();
const { getTournamentOrchestrator } = require('../../services');

/**
 * @swagger
 * /api/matches/{id}:
 *   get:
 *     summary: Get match by ID
 *     tags: [Matches]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Match details
 *       404:
 *         description: Match not found
 */
router.get('/:id', async (req, res) => {
  try {
    const orchestrator = getTournamentOrchestrator();
    const match = await orchestrator.matches.getById(req.params.id);

    if (!match) {
      return res.status(404).json({
        success: false,
        error: 'Match not found'
      });
    }

    res.json({
      success: true,
      data: match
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
 * /api/matches/{id}/result:
 *   post:
 *     summary: Submit match result
 *     tags: [Matches]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - results
 *             properties:
 *               results:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     stage_participant_id:
 *                       type: string
 *                     placement:
 *                       type: integer
 *                     score:
 *                       type: integer
 *                     time:
 *                       type: number
 *                     result:
 *                       type: string
 *                       enum: [WIN, LOSS, DRAW, FORFEIT, DISQUALIFIED]
 *                     points_earned:
 *                       type: integer
 *     responses:
 *       200:
 *         description: Result submitted
 */
router.post('/:id/result', async (req, res) => {
  try {
    const orchestrator = getTournamentOrchestrator();
    const result = await orchestrator.submitMatchResult(req.params.id, req.body.results);

    res.json({
      success: true,
      data: result,
      message: 'Match result submitted successfully'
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
 * /api/matches/{id}/winner:
 *   post:
 *     summary: Quick submit winner (1v1 matches)
 *     tags: [Matches]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - winner_stage_participant_id
 *             properties:
 *               winner_stage_participant_id:
 *                 type: string
 *     responses:
 *       200:
 *         description: Winner submitted
 */
router.post('/:id/winner', async (req, res) => {
  try {
    const orchestrator = getTournamentOrchestrator();
    const result = await orchestrator.matches.submitWinner(
      req.params.id,
      req.body.winner_stage_participant_id
    );

    res.json({
      success: true,
      data: result,
      message: 'Winner submitted successfully'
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
 * /api/matches/{id}/forfeit:
 *   post:
 *     summary: Record a forfeit
 *     tags: [Matches]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - forfeiting_stage_participant_id
 *             properties:
 *               forfeiting_stage_participant_id:
 *                 type: string
 *     responses:
 *       200:
 *         description: Forfeit recorded
 */
router.post('/:id/forfeit', async (req, res) => {
  try {
    const orchestrator = getTournamentOrchestrator();
    const result = await orchestrator.matches.recordForfeit(
      req.params.id,
      req.body.forfeiting_stage_participant_id
    );

    res.json({
      success: true,
      data: result,
      message: 'Forfeit recorded'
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
 * /api/matches/{id}/status:
 *   patch:
 *     summary: Update match status
 *     tags: [Matches]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - status
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [SCHEDULED, IN_PROGRESS, COMPLETED, CANCELLED]
 *     responses:
 *       200:
 *         description: Status updated
 */
router.patch('/:id/status', async (req, res) => {
  try {
    const orchestrator = getTournamentOrchestrator();
    const match = await orchestrator.matches.updateStatus(req.params.id, req.body.status);

    res.json({
      success: true,
      data: match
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
 * /api/matches/{id}/participants:
 *   get:
 *     summary: Get match participants
 *     tags: [Matches]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Match participants
 */
router.get('/:id/participants', async (req, res) => {
  try {
    const orchestrator = getTournamentOrchestrator();
    const participants = await orchestrator.matches.getParticipants(req.params.id);

    res.json({
      success: true,
      data: participants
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
 * /api/matches/{id}/reset:
 *   post:
 *     summary: Reset match (clear results)
 *     tags: [Matches]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Match reset
 */
router.post('/:id/reset', async (req, res) => {
  try {
    const orchestrator = getTournamentOrchestrator();
    const match = await orchestrator.matches.reset(req.params.id);

    res.json({
      success: true,
      data: match,
      message: 'Match reset successfully'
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
 * /api/matches/{id}:
 *   delete:
 *     summary: Delete match
 *     tags: [Matches]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Match deleted
 */
router.delete('/:id', async (req, res) => {
  try {
    const orchestrator = getTournamentOrchestrator();
    await orchestrator.matches.delete(req.params.id);

    res.json({
      success: true,
      message: 'Match deleted'
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

module.exports = router;
