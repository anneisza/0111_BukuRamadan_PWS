const assert = require('node:assert/strict');
const test = require('node:test');

process.env.NODE_ENV = 'development';
process.env.DB_DIALECT = 'postgres';
process.env.DB_USER = 'postgres';
process.env.DB_DATABASE = 'test';
process.env.JWT_ACCESS_SECRET = 'test-access-secret';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret';

const db = require('../models');
let databaseCalls = 0;
db.sequelize.sync = async () => {
  databaseCalls++;
};

const app = require('../index');
const apiRouter = require('../routes/apiRoutes');

const PUBLIC_PATHS = [
  '/auth/register',
  '/auth/login',
  '/auth/refresh',
  '/laporan-ramadan/bukti/{idUser}/{tahun}',
];

test('Swagger, OpenAPI, JWT, dan kecocokan route BukuRamadan', async () => {
  const server = app.listen(0, '127.0.0.1');
  try {
    await new Promise((resolve, reject) => {
      server.once('listening', resolve);
      server.once('error', reject);
    });
    const base = `http://127.0.0.1:${server.address().port}`;

    const docs = await fetch(`${base}/api-docs`);
    assert.equal(docs.status, 200);
    assert.match(await docs.text(), /SwaggerUIBundle/);

    const response = await fetch(`${base}/openapi.json`);
    assert.equal(response.status, 200);
    const spec = await response.json();
    assert.equal(spec.openapi, '3.0.3');
    assert.equal(spec.servers[0].url, '/');
    assert.equal(databaseCalls, 0);

    const actual = apiRouter.stack
      .filter((layer) => layer.route)
      .flatMap((layer) =>
        Object.keys(layer.route.methods).map(
          (m) => `${m} ${layer.route.path.replace(/:(\w+)/g, '{$1}')}`
        )
      );
    const documented = Object.entries(spec.paths).flatMap(([p, ops]) =>
      Object.keys(ops).map((m) => `${m} ${p}`)
    );
    assert.deepEqual(documented.sort(), actual.sort());

    for (const [routePath, ops] of Object.entries(spec.paths)) {
      for (const op of Object.values(ops)) {
        assert.deepEqual(
          op.security,
          PUBLIC_PATHS.includes(routePath) ? undefined : [{ bearer: [] }]
        );
      }
    }

    const verifyRefs = (node) => {
      if (!node || typeof node !== 'object') return;
      if (node.$ref) {
        assert.ok(spec.components.schemas[node.$ref.split('/').pop()], node.$ref);
      }
      for (const child of Object.values(node)) verifyRefs(child);
    };
    verifyRefs(spec);

    const protectedRes = await fetch(`${base}/amalan`);
    assert.equal(protectedRes.status, 401);
    assert.equal(databaseCalls, 1);

    const emptyLogin = await fetch(`${base}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
    });
    assert.ok([400, 401].includes(emptyLogin.status));
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
