const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Aliado API',
      version: '1.0.0',
      description: 'API do assistente financeiro Aliado para gerenciamento de transações, categorias e relatórios',
      contact: {
        name: 'Aliado Support',
        email: 'support@aliado.com',
      },
      license: {
        name: 'MIT',
      },
    },
    servers: [
      {
        url: 'http://localhost:3001/api',
        description: 'Servidor de desenvolvimento',
      },
      {
        url: 'https://api.aliado.com/api',
        description: 'Servidor de produção',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
    security: [
      {
        bearerAuth: [],
      },
    ],
  },
  apis: ['./src/modules/**/*.controller.ts', // Path to the API docs
};

const outputFile = './swagger.json';

swaggerJsdoc(options, (err, data) => {
  if (err) {
    console.error('Erro ao gerar documentação Swagger:', err);
  } else {
    console.log('Documentação Swagger gerada com sucesso:', outputFile);
  }
});
