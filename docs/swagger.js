const express = require('express');
const swaggerDocument = require('./openapi.json');

const router = express.Router();
const swaggerCDN = [
  'https:',
  '',
  'https://cloudflare.com',
  'ajax',
  'libs',
  'swagger-ui',
  '5.17.14',
].join('/');


router.get('/openapi.json', (req, res) => {
  res.json(swaggerDocument);
});

router.get('/api-docs', (req, res) => {
  res.type('html').send(`<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>API BukuRamadan - Swagger UI</title>
  <link rel="stylesheet" href="${swaggerCDN}/swagger-ui.css" />
</head>
<body>
  <div id="ui"></div>
  <script src="${swaggerCDN}/swagger-ui-bundle.js"></script>
  <script>
    window.onload = function () {
      SwaggerUIBundle({
        url: '/openapi.json',
        dom_id: '#ui',
        deepLinking: true,
        persistAuthorization: false,
        validatorUrl: null
      });
    };
  </script>
</body>
</html>`);
});

module.exports = router;
