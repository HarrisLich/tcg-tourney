/**
 * Stage API Routes
 */

const express = require('express');
const router = express.Router();
const { getTournamentOrchestrator } = require('../../services');

/**
 * @swagger
 * /api/stages:
 *   post:
 *     summary: Create a new stage
 *     tags: [Stages]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - tournament_id
 *               - stage_name
 *               - format_type
 *             properties:
 *               tournament_id:
 *                 type: string
 *               stage_order:
 *                 type: integer
 *               stage_name:
 *                 type: string
 *               format_type:
 *                 type: string
 *                 enum: [SINGLE_ELIM, DOUBLE_ELIM, ROUND_ROBIN, SWISS, FREE_FOR_ALL, GRAND_PRIX, TIME_TRIAL]
 *               advancement_rule:
 *                 type: object
 *               settings:
 *                 type: object
 *     responses:
 *       201:
 *         description: Stage created
 */
router.post('/', async (req, res) => {
  try {
    const orchestrator = getTournamentOrchestrator();
    const stage = await orchestrator.stages.create(req.body);

    res.status(201).json({
      success: true,
      data: stage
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
 * /api/stages/{id}:
 *   get:
 *     summary: Get stage by ID
 *     tags: [Stages]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Stage details
 *       404:
 *         description: Stage not found
 */
router.get('/:id', async (req, res) => {
  try {
    const orchestrator = getTournamentOrchestrator();
    const stage = await orchestrator.stages.getById(req.params.id);

    if (!stage) {
      return res.status(404).json({
        success: false,
        error: 'Stage not found'
      });
    }

    res.json({
      success: true,
      data: stage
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
 * /api/stages/{id}/start:
 *   post:
 *     summary: Start a stage
 *     tags: [Stages]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Stage started
 */
router.post('/:id/start', async (req, res) => {
  try {
    const orchestrator = getTournamentOrchestrator();
    const stage = await orchestrator.stages.start(req.params.id);

    res.json({
      success: true,
      data: stage,
      message: 'Stage started'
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
 * /api/stages/{id}/complete:
 *   post:
 *     summary: Complete a stage
 *     tags: [Stages]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Stage completed
 */
router.post('/:id/complete', async (req, res) => {
  try {
    const orchestrator = getTournamentOrchestrator();
    const result = await orchestrator.completeStage(req.params.id);

    res.json({
      success: true,
      data: result,
      message: result.tournament_complete ? 'Tournament completed!' : 'Stage completed, advanced to next stage'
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
 * /api/stages/{id}/participants:
 *   get:
 *     summary: Get stage participants
 *     tags: [Stages]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of participants
 */
router.get('/:id/participants', async (req, res) => {
  try {
    const orchestrator = getTournamentOrchestrator();
    const participants = await orchestrator.stages.getParticipants(req.params.id);

    res.json({
      success: true,
      data: participants,
      count: participants.length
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
 * /api/stages/{id}/matches:
 *   get:
 *     summary: Get all matches in a stage
 *     tags: [Stages]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: round
 *         schema:
 *           type: integer
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of matches
 */
router.get('/:id/matches', async (req, res) => {
  try {
    const orchestrator = getTournamentOrchestrator();
    const filters = {
      round_number: req.query.round ? parseInt(req.query.round) : undefined,
      status: req.query.status
    };

    const matches = await orchestrator.matches.getByStage(req.params.id, filters);

    res.json({
      success: true,
      data: matches,
      count: matches.length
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
 * /api/stages/{id}/standings:
 *   get:
 *     summary: Get stage standings
 *     tags: [Stages]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Stage standings
 */
router.get('/:id/standings', async (req, res) => {
  try {
    const orchestrator = getTournamentOrchestrator();
    const standings = await orchestrator.standings.getByStage(req.params.id);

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
 * /api/stages/{id}/generate-matches:
 *   post:
 *     summary: Generate matches for stage
 *     tags: [Stages]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Matches generated
 */
router.post('/:id/generate-matches', async (req, res) => {
  try {
    const orchestrator = getTournamentOrchestrator();
    const matches = await orchestrator.matchGenerationService.generateMatches(req.params.id);

    res.json({
      success: true,
      data: matches,
      count: matches.length,
      message: 'Matches generated successfully'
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
 * /api/stages/{id}:
 *   delete:
 *     summary: Delete stage
 *     tags: [Stages]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Stage deleted
 */
router.delete('/:id', async (req, res) => {
  try {
    const orchestrator = getTournamentOrchestrator();
    await orchestrator.stages.delete(req.params.id);

    res.json({
      success: true,
      message: 'Stage deleted'
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

module.exports = router;
