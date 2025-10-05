/**
 * Participant API Routes
 */

const express = require('express');
const router = express.Router();
const { getTournamentOrchestrator } = require('../../services');

/**
 * @swagger
 * /api/participants:
 *   post:
 *     summary: Create a new participant
 *     tags: [Participants]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - type
 *             properties:
 *               name:
 *                 type: string
 *               type:
 *                 type: string
 *                 enum: [INDIVIDUAL, TEAM]
 *               email:
 *                 type: string
 *               skill_rating:
 *                 type: integer
 *               metadata:
 *                 type: object
 *     responses:
 *       201:
 *         description: Participant created successfully
 *       400:
 *         description: Invalid input
 */
router.post('/', async (req, res) => {
  try {
    const orchestrator = getTournamentOrchestrator();
    const participant = await orchestrator.participants.create(req.body);

    res.status(201).json({
      success: true,
      data: participant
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
 * /api/participants:
 *   get:
 *     summary: Get all participants
 *     tags: [Participants]
 *     parameters:
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           enum: [INDIVIDUAL, TEAM]
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *       - in: query
 *         name: offset
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: List of participants
 */
router.get('/', async (req, res) => {
  try {
    const orchestrator = getTournamentOrchestrator();
    const filters = {
      type: req.query.type,
      search: req.query.search,
      limit: req.query.limit ? parseInt(req.query.limit) : undefined,
      offset: req.query.offset ? parseInt(req.query.offset) : undefined
    };

    const participants = await orchestrator.participants.getAll(filters);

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
 * /api/participants/{id}:
 *   get:
 *     summary: Get participant by ID
 *     tags: [Participants]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Participant details
 *       404:
 *         description: Participant not found
 */
router.get('/:id', async (req, res) => {
  try {
    const orchestrator = getTournamentOrchestrator();
    const participant = await orchestrator.participants.getById(req.params.id);

    if (!participant) {
      return res.status(404).json({
        success: false,
        error: 'Participant not found'
      });
    }

    res.json({
      success: true,
      data: participant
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
 * /api/participants/{id}:
 *   put:
 *     summary: Update participant
 *     tags: [Participants]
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
 *             properties:
 *               name:
 *                 type: string
 *               email:
 *                 type: string
 *               skill_rating:
 *                 type: integer
 *               metadata:
 *                 type: object
 *     responses:
 *       200:
 *         description: Participant updated
 *       404:
 *         description: Participant not found
 */
router.put('/:id', async (req, res) => {
  try {
    const orchestrator = getTournamentOrchestrator();
    const participant = await orchestrator.participants.update(req.params.id, req.body);

    res.json({
      success: true,
      data: participant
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
 * /api/participants/{id}:
 *   delete:
 *     summary: Delete participant
 *     tags: [Participants]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Participant deleted
 */
router.delete('/:id', async (req, res) => {
  try {
    const orchestrator = getTournamentOrchestrator();
    await orchestrator.participants.delete(req.params.id);

    res.json({
      success: true,
      message: 'Participant deleted'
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
 * /api/participants/{id}/stats:
 *   get:
 *     summary: Get participant statistics
 *     tags: [Participants]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Participant statistics
 */
router.get('/:id/stats', async (req, res) => {
  try {
    const orchestrator = getTournamentOrchestrator();
    const stats = await orchestrator.participants.getStats(req.params.id);

    res.json({
      success: true,
      data: stats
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
 * /api/participants/search:
 *   get:
 *     summary: Search participants by name
 *     tags: [Participants]
 *     parameters:
 *       - in: query
 *         name: q
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Search results
 */
router.get('/search', async (req, res) => {
  try {
    const orchestrator = getTournamentOrchestrator();
    const limit = req.query.limit ? parseInt(req.query.limit) : 20;
    const results = await orchestrator.participants.search(req.query.q, limit);

    res.json({
      success: true,
      data: results,
      count: results.length
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

module.exports = router;
