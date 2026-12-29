const express = require("express");
const router = express.Router();

const authController = require("../controllers/authController");
const authMiddleware = [
  require("../middleware/authMiddleware"),
  require("../middleware/roleMiddleware")("siswa"),
];
const {
  validateRegister,
  validateLogin,
} = require("../validations/authValidation");

const puasaSalatController = require("../controllers/puasaSalatController");
const {
  validateCreatePuasa,
  validateUpdatePuasa,
  validateIdPuasa,
  validateFilterTanggal,
} = require("../validations/puasaSalatValidation");

const amalanController = require("../controllers/amalanController");
const {
  validateCreateAmalan,
  validateUpdateAmalan,
  validateIdAmalan,
  validateFilterAmalan,
} = require("../validations/amalanValidation");

const { handleUploadSingle } = require("../middleware/uploadMiddleware");
const ceramahController = require("../controllers/ceramahController");
const {
  validateCreateCeramah,
  validateUpdateCeramah,
  validateIdCeramah,
  validateFilterCeramah,
} = require("../validations/ceramahValidation");

const tilawahController = require("../controllers/tilawahController");
const {
  validateCreateTilawah,
  validateUpdateTilawah,
  validateIdTilawah,
  validateFilterTilawah,
} = require("../validations/tilawahValidation");

const laporanController = require("../controllers/laporanRamadanController");
const {
  validateTahunQuery,
  validateUploadFotoLaporan,
  validateEksporLaporan,
} = require("../validations/laporanRamadanValidation");

// ===== AUTH =====
router.post("/auth/register", validateRegister, authController.register);
router.post("/auth/login", validateLogin, authController.login);
router.post("/auth/refresh", authController.refresh);
router.get("/auth/me", authMiddleware, authController.me);

// ===== PUASA & SALAT =====
router.get(
  "/puasa-salat",
  authMiddleware,
  validateFilterTanggal,
  puasaSalatController.getAllPuasa,
);
router.get(
  "/puasa-salat/:id",
  authMiddleware,
  validateIdPuasa,
  puasaSalatController.getPuasaById,
);
router.post(
  "/puasa-salat",
  authMiddleware,
  validateCreatePuasa,
  puasaSalatController.createPuasa,
);
router.put(
  "/puasa-salat/:id",
  authMiddleware,
  validateUpdatePuasa,
  puasaSalatController.updatePuasa,
);
router.delete(
  "/puasa-salat/:id",
  authMiddleware,
  validateIdPuasa,
  puasaSalatController.deletePuasa,
);

// ===== AMALAN =====
router.get(
  "/amalan",
  authMiddleware,
  validateFilterAmalan,
  amalanController.getAllAmalan,
);
router.get(
  "/amalan/:id",
  authMiddleware,
  validateIdAmalan,
  amalanController.getAmalanById,
);
router.post(
  "/amalan",
  authMiddleware,
  validateCreateAmalan,
  amalanController.createAmalan,
);
router.put(
  "/amalan/:id",
  authMiddleware,
  validateUpdateAmalan,
  amalanController.updateAmalan,
);
router.delete(
  "/amalan/:id",
  authMiddleware,
  validateIdAmalan,
  amalanController.deleteAmalan,
);

// ===== CERAMAH =====
router.get(
  "/ceramah",
  authMiddleware,
  validateFilterCeramah,
  ceramahController.getAllCeramah,
);
router.get(
  "/ceramah/:id",
  authMiddleware,
  validateIdCeramah,
  ceramahController.getCeramahById,
);
router.post(
  "/ceramah",
  authMiddleware,
  handleUploadSingle("foto_bukti"),
  validateCreateCeramah,
  ceramahController.createCeramah,
);
router.put(
  "/ceramah/:id",
  authMiddleware,
  handleUploadSingle("foto_bukti"),
  validateUpdateCeramah,
  ceramahController.updateCeramah,
);
router.delete(
  "/ceramah/:id",
  authMiddleware,
  validateIdCeramah,
  ceramahController.deleteCeramah,
);

// ===== TILAWAH =====
router.get(
  "/tilawah",
  authMiddleware,
  validateFilterTilawah,
  tilawahController.getAllTilawah,
);
router.get(
  "/tilawah/:id",
  authMiddleware,
  validateIdTilawah,
  tilawahController.getTilawahById,
);
router.post(
  "/tilawah",
  authMiddleware,
  validateCreateTilawah,
  tilawahController.createTilawah,
);
router.put(
  "/tilawah/:id",
  authMiddleware,
  validateUpdateTilawah,
  tilawahController.updateTilawah,
);
router.delete(
  "/tilawah/:id",
  authMiddleware,
  validateIdTilawah,
  tilawahController.deleteTilawah,
);

// ===== LAPORAN RAMADAN & BERANDA =====
router.get(
  "/laporan-ramadan/rekap",
  authMiddleware,
  validateTahunQuery,
  laporanController.getRekapLaporan,
);
router.post(
  "/laporan-ramadan/foto",
  authMiddleware,
  handleUploadSingle("foto_bersama_orangtua"),
  validateUploadFotoLaporan,
  laporanController.uploadFotoOrangtua,
);
router.post(
  "/laporan-ramadan/ekspor",
  authMiddleware,
  validateEksporLaporan,
  laporanController.tandaiEksporLaporan,
);
router.get(
  "/laporan-ramadan/bukti/:idUser/:tahun",
  laporanController.lihatGaleriBuktiPublik,
);

// ===== CRUDS LAPORAN =====
const laporanCrud = require("../controllers/laporanCrudController");
router.get("/laporan-ramadan", authMiddleware, laporanCrud.list);
router.post("/laporan-ramadan", authMiddleware, laporanCrud.create);
router.get("/laporan-ramadan/:id", authMiddleware, laporanCrud.detail);
router.put("/laporan-ramadan/:id", authMiddleware, laporanCrud.update);
router.delete("/laporan-ramadan/:id", authMiddleware, laporanCrud.remove);

// ===== CHATBOT =====
router.post(
  "/chat",
  authMiddleware,
  require("../controllers/chatController").chat,
);

module.exports = router;
