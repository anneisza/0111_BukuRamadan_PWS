const fs = require('fs');
const path = require('path');
const multer = require('multer');

const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');
const useSupabase = Boolean(process.env.SUPABASE_URL);
if (!useSupabase) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const disk = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOAD_DIR);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
    cb(null, uniqueName);
  },
});

const storage = useSupabase ? multer.memoryStorage() : disk;

async function kirimKeSupabase(file) {
  file.filename = `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname).toLowerCase()}`;
  const { SUPABASE_URL, SUPABASE_BUCKET, SUPABASE_SERVICE_KEY: key } = process.env;
  const r = await fetch(`${SUPABASE_URL}/storage/v1/object/${SUPABASE_BUCKET}/${file.filename}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, apikey: key, 'Content-Type': file.mimetype },
    body: file.buffer,
  });
  if (!r.ok) throw new Error(`Upload gagal: ${await r.text()}`);
}


const fileFilter = (req, file, cb) => {
  const allowed = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowed.includes(file.mimetype)) {
    const err = new Error('Format foto wajib JPG, PNG, atau WEBP.');
    err.status = 400;
    return cb(err, false);
  }
  return cb(null, true);
};

const uploadFoto = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 },
});

const handleUploadSingle = (fieldName) => (req, res, next) => {
  uploadFoto.single(fieldName)(req, res, (err) => {
    if (err) {
      return res.status(err.status || 400).json({
        message: err.message || 'Gagal mengunggah foto.',
      });
    }
    if (useSupabase && req.file) return kirimKeSupabase(req.file).then(() => next(), next);
    return next();
  });
};

module.exports = {
  handleUploadSingle,
};
