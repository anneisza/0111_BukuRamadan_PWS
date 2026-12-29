require('dotenv').config();
const path = require('path');
const express = require('express');
const db = require('./models');

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(express.static(path.join(__dirname, 'public')));

// foto: pakai Supabase Storage jika diatur, kalau tidak dari folder lokal
if (process.env.SUPABASE_URL) {
  app.get('/uploads/:name', (req, res) => res.redirect(
    `${process.env.SUPABASE_URL}/storage/v1/object/public/${process.env.SUPABASE_BUCKET}/${encodeURIComponent(req.params.name)}`));
} else {
  app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
}


app.get('/', (req, res) => {
  res.json({ message: 'API BukuRamadan aktif' });
});

app.use(require('./docs/swagger'));

let ready;
app.use(async (req, res, next) => {
  try {
    ready = ready || db.sequelize.sync();
    await ready;
    next();
  } catch (err) {
    ready = null;
    next(err);
  }
});

app.use('/', require('./routes/apiRoutes'));

app.use((req, res) => res.status(404).json({ message: 'Endpoint tidak ditemukan.' }));
app.use((err, req, res, next) => {
  console.error(err);
  const status = err.status || 500;
  res.status(status).json({ message: status < 500 ? err.message : 'Terjadi kesalahan pada server.' });
});


if (require.main === module) {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => {
    console.log(`Server : http://localhost:${PORT}`);
    console.log(`Swagger: http://localhost:${PORT}/api-docs`);
    console.log(`Chatbot: http://localhost:${PORT}/chat.html`);
  });
}

module.exports = app;

