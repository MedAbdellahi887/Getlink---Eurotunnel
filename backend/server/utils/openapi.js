const ok = { 200: { description: 'OK' } };

export const openapi = {
  openapi: '3.0.3',
  info: {
    title: 'Mission sous la Manche — API',
    version: '1.0.0',
    description:
      "API REST du compagnon de traversée Eurotunnel. Le frontend est offline-first : cette API est un complément utile en ligne, jamais bloquant.",
  },
  servers: [{ url: '/api' }],
  paths: {
    '/journey/config': { get: { tags: ['Journey'], summary: 'Configuration de la traversée', responses: ok } },
    '/journey/events': { get: { tags: ['Journey'], summary: 'Les cinq événements de la traversée', responses: ok } },
    '/journey/status': { get: { tags: ['Journey'], summary: "État de l'API (utilisé pour la détection de connexion)", responses: ok } },
    '/activities': { get: { tags: ['Activities'], summary: 'Liste des activités', responses: ok } },
    '/activities/{id}': {
      get: {
        tags: ['Activities'],
        summary: 'Détail d’une activité',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { ...ok, 404: { description: 'Introuvable' } },
      },
    },
    '/activities/quiz/questions': {
      get: {
        tags: ['Activities'],
        summary: 'Questions de quiz',
        parameters: [
          { name: 'category', in: 'query', schema: { type: 'string', enum: ['france', 'uk', 'shared'] } },
          { name: 'lang', in: 'query', schema: { type: 'string', enum: ['fr', 'en'] } },
          { name: 'difficulty', in: 'query', schema: { type: 'string', enum: ['easy', 'medium', 'hard'] } },
        ],
        responses: ok,
      },
    },
    '/activities/treasure-hunt': { get: { tags: ['Activities'], summary: 'Chasse au trésor en famille', responses: ok } },
    '/scores': {
      post: {
        tags: ['Scores'],
        summary: 'Enregistrer un score (idempotent via clientId)',
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/Score' } } },
        },
        responses: { 201: { description: 'Créé' }, 200: { description: 'Doublon ignoré' }, 400: { description: 'Données invalides' } },
      },
    },
    '/scores/leaderboard': {
      get: {
        tags: ['Scores'],
        summary: 'Classement',
        parameters: [
          { name: 'activity', in: 'query', schema: { type: 'string' } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 10 } },
        ],
        responses: ok,
      },
    },
    '/sync': {
      post: {
        tags: ['Sync'],
        summary: 'Synchroniser des scores en attente (sans doublons)',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { type: 'object', properties: { scores: { type: 'array', items: { $ref: '#/components/schemas/Score' } } } },
            },
          },
        },
        responses: ok,
      },
    },
    '/sync/status': { get: { tags: ['Sync'], summary: 'État de la synchronisation', responses: ok } },
  },
  components: {
    schemas: {
      Score: {
        type: 'object',
        required: ['clientId', 'player', 'activity', 'score'],
        properties: {
          clientId: { type: 'string', example: 'c0ffee12-3456-7890' },
          player: { type: 'string', example: 'Léa' },
          activity: { type: 'string', enum: ['quiz-france', 'quiz-uk', 'quiz-shared', 'memory', 'wordsearch', 'puzzle', 'guess'] },
          score: { type: 'integer', example: 850 },
          durationSec: { type: 'integer', example: 120 },
          difficulty: { type: 'string', enum: ['easy', 'medium', 'hard'] },
        },
      },
    },
  },
};
