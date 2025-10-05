/**
 * Tournament API Routes
 */

const express = require('express');
const router = express.Router();
const { getTournamentOrchestrator } = require('../../services');

/**
 * @swagger
 * /api/tournaments:
 *   post:
 *     summary: Create a new tournament
 *     tags: [Tournaments]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - tournament_type
 *             properties:
 *               name:
 *                 type: string
 *               game:
 *                 type: string
 *               tournament_type:
 *                 type: string
 *                 enum: [SINGLE_STAGE, MULTI_STAGE]
 *               start_date:
 *                 type: string
 *                 format: date-time
 *               end_date:
 *                 type: string
 *                 format: date-time
 *               max_participants:
 *                 type: integer
 *               settings:
 *                 type: object
 *               stages:
 *                 type: array
 *                 items:
 *                   type: object
 *     responses:
 *       201:
 *         description: Tournament created
 */
router.post('/', async (req, res) => {
  try {
    const orchestrator = getTournamentOrchestrator();
    const result = await orchestrator.createTournament(req.body);

    res.status(201).json({
      success: true,
      data: result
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
 * /api/tournaments:
 *   get:
 *     summary: Get all tournaments
 *     tags: [Tournaments]
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [DRAFT, REGISTRATION, ACTIVE, COMPLETED, CANCELLED]
 *       - in: query
 *         name: game
 *         schema:
 *           type: string
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of tournaments
 */
router.get('/', async (req, res) => {
  try {
    const orchestrator = getTournamentOrchestrator();
    const filters = {
      status: req.query.status,
      game: req.query.game,
      search: req.query.search,
      limit: req.query.limit ? parseInt(req.query.limit) : undefined,
      offset: req.query.offset ? parseInt(req.query.offset) : undefined
    };

    const tournaments = await orchestrator.tournaments.getAll(filters);

    res.json({
      success: true,
      data: tournaments,
      count: tournaments.length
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
 * /api/tournaments/{id}:
 *   get:
 *     summary: Get tournament by ID
 *     tags: [Tournaments]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: include
 *         schema:
 *           type: string
 *           enum: [full, basic]
 *     responses:
 *       200:
 *         description: Tournament details
 *       404:
 *         description: Tournament not found
 */
router.get('/:id', async (req, res) => {
  try {
    const orchestrator = getTournamentOrchestrator();
    const includeRelations = req.query.include === 'full';
    const tournament = await orchestrator.tournaments.getById(req.params.id, includeRelations);

    if (!tournament) {
      return res.status(404).json({
        success: false,
        error: 'Tournament not found'
      });
    }

    res.json({
      success: true,
      data: tournament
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
 * /api/tournaments/{id}/state:
 *   get:
 *     summary: Get complete tournament state
 *     tags: [Tournaments]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Complete tournament state
 */
router.get('/:id/state', async (req, res) => {
  try {
    const orchestrator = getTournamentOrchestrator();
    const state = await orchestrator.getTournamentState(req.params.id);

    res.json({
      success: true,
      data: state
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
 * /api/tournaments/{id}/summary:
 *   get:
 *     summary: Get tournament summary
 *     tags: [Tournaments]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Tournament summary
 */
router.get('/:id/summary', async (req, res) => {
  try {
    const orchestrator = getTournamentOrchestrator();
    const summary = await orchestrator.tournaments.getSummary(req.params.id);

    res.json({
      success: true,
      data: summary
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
 * /api/tournaments/{id}:
 *   put:
 *     summary: Update tournament
 *     tags: [Tournaments]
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
 *     responses:
 *       200:
 *         description: Tournament updated
 */
router.put('/:id', async (req, res) => {
  try {
    const orchestrator = getTournamentOrchestrator();
    const tournament = await orchestrator.tournaments.update(req.params.id, req.body);

    res.json({
      success: true,
      data: tournament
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
 * /api/tournaments/{id}/status:
 *   patch:
 *     summary: Change tournament status
 *     tags: [Tournaments]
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
 *                 enum: [DRAFT, REGISTRATION, ACTIVE, COMPLETED, CANCELLED]
 *     responses:
 *       200:
 *         description: Status updated
 */
router.patch('/:id/status', async (req, res) => {
  try {
    const orchestrator = getTournamentOrchestrator();
    const tournament = await orchestrator.tournaments.changeStatus(req.params.id, req.body.status);

    res.json({
      success: true,
      data: tournament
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
 * /api/tournaments/{id}/register:
 *   post:
 *     summary: Register participant to tournament
 *     tags: [Tournaments]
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
 *               - participant_id
 *             properties:
 *               participant_id:
 *                 type: string
 *               seed:
 *                 type: integer
 *               metadata:
 *                 type: object
 *     responses:
 *       201:
 *         description: Participant registered
 */
router.post('/:id/register', async (req, res) => {
  try {
    const orchestrator = getTournamentOrchestrator();
    const { participant_id, seed, metadata } = req.body;

    const registration = await orchestrator.tournaments.registerParticipant(
      req.params.id,
      participant_id,
      { seed, metadata }
    );

    res.status(201).json({
      success: true,
      data: registration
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
 * /api/tournaments/{id}/unregister:
 *   post:
 *     summary: Unregister participant from tournament
 *     tags: [Tournaments]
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
 *               - participant_id
 *             properties:
 *               participant_id:
 *                 type: string
 *     responses:
 *       200:
 *         description: Participant unregistered
 */
router.post('/:id/unregister', async (req, res) => {
  try {
    const orchestrator = getTournamentOrchestrator();
    await orchestrator.tournaments.unregisterParticipant(req.params.id, req.body.participant_id);

    res.json({
      success: true,
      message: 'Participant unregistered'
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
 * /api/tournaments/{id}/participants:
 *   get:
 *     summary: Get tournament participants
 *     tags: [Tournaments]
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
    const participants = await orchestrator.tournaments.getParticipants(req.params.id);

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
 * /api/tournaments/{id}/checkin:
 *   post:
 *     summary: Bulk check-in participants
 *     tags: [Tournaments]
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
 *               - participant_ids
 *             properties:
 *               participant_ids:
 *                 type: array
 *                 items:
 *                   type: string
 *     responses:
 *       200:
 *         description: Participants checked in
 */
router.post('/:id/checkin', async (req, res) => {
  try {
    const orchestrator = getTournamentOrchestrator();
    const result = await orchestrator.tournaments.bulkCheckIn(req.params.id, req.body.participant_ids);

    res.json({
      success: true,
      data: result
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
 * /api/tournaments/{id}/start:
 *   post:
 *     summary: Start tournament
 *     tags: [Tournaments]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Tournament started
 */
router.post('/:id/start', async (req, res) => {
  try {
    const orchestrator = getTournamentOrchestrator();
    const result = await orchestrator.startTournament(req.params.id);

    res.json({
      success: true,
      data: result,
      message: 'Tournament started successfully'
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
 * /api/tournaments/{id}/stages:
 *   get:
 *     summary: Get tournament stages
 *     tags: [Tournaments]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of stages
 */
router.get('/:id/stages', async (req, res) => {
  try {
    const orchestrator = getTournamentOrchestrator();
    const stages = await orchestrator.stages.getByTournament(req.params.id);

    res.json({
      success: true,
      data: stages,
      count: stages.length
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
 * /api/tournaments/{id}:
 *   delete:
 *     summary: Delete tournament
 *     tags: [Tournaments]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Tournament deleted
 */
router.delete('/:id', async (req, res) => {
  try {
    const orchestrator = getTournamentOrchestrator();
    await orchestrator.tournaments.delete(req.params.id);

    res.json({
      success: true,
      message: 'Tournament deleted'
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

module.exports = router;
