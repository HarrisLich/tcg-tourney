const swaggerJsdoc = require('swagger-jsdoc');

const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'TCG Tournament API',
      version: '1.0.0',
      description: 'A comprehensive REST API for managing TCG tournaments with authentication, participant management, tournament creation, match tracking, and standings calculation.',
      contact: {
        name: 'API Support',
        email: 'support@tcgtourney.com'
      },
      license: {
        name: 'ISC',
        url: 'https://opensource.org/licenses/ISC'
      }
    },
    servers: [
      {
        url: `http://localhost:${process.env.PORT || 3000}`,
        description: 'Development server'
      },
      {
        url: 'https://api.tcgtourney.com',
        description: 'Production server'
      }
    ],
    tags: [
      {
        name: 'Authentication',
        description: 'User authentication and session management'
      },
      {
        name: 'Participants',
        description: 'Participant (players/teams) management'
      },
      {
        name: 'Tournaments',
        description: 'Tournament creation and management'
      },
      {
        name: 'Stages',
        description: 'Tournament stage operations'
      },
      {
        name: 'Matches',
        description: 'Match management and results'
      },
      {
        name: 'Standings',
        description: 'Rankings and leaderboards'
      },
      {
        name: 'General',
        description: 'General API information'
      },
      {
        name: 'Health',
        description: 'Health check and monitoring'
      },
      {
        name: 'Database',
        description: 'Database connectivity tests'
      }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Enter your JWT token from /api/auth/login'
        }
      },
      schemas: {
        HealthResponse: {
          type: 'object',
          properties: {
            status: {
              type: 'string',
              example: 'OK'
            },
            timestamp: {
              type: 'string',
              format: 'date-time',
              example: '2024-01-01T00:00:00.000Z'
            },
            uptime: {
              type: 'number',
              example: 123.456
            }
          }
        },
        Error: {
          type: 'object',
          properties: {
            success: {
              type: 'boolean',
              example: false
            },
            error: {
              type: 'string',
              example: 'Error message'
            }
          }
        },
        Success: {
          type: 'object',
          properties: {
            success: {
              type: 'boolean',
              example: true
            },
            message: {
              type: 'string'
            }
          }
        }
      }
    },
    security: []
  },
  apis: ['./index.js', './src/routes/*.js', './src/routes/api/*.js'] // Path to the API files
};

const swaggerSpec = swaggerJsdoc(swaggerOptions);

module.exports = swaggerSpec;
