const { Op, cast, col, where: sqlWhere } = require('sequelize');
const db = require('../models');
const Laporan = db.LaporanRamadan;

const wrap = (fn) => (req, res, next) => fn(req, res, next).catch(next);
const tahunValid = (t) => Number.isInteger(Number(t)) && Number(t) >= 2000 && Number(t) <= 2100;
const milik = (req) => ({ id_laporan: Number(req.params.id) || 0, id_user: req.user.id_user });

const cekTahun = async (req, res, kecualiId = 0) => {
  const { tahun_ramadan } = req.body || {};
  if (!tahunValid(tahun_ramadan)) {
    res.status(400).json({ message: 'tahun_ramadan wajib 2000-2100.' });
    return false;
  }
  const ada = await Laporan.findOne({
    where: { id_user: req.user.id_user, tahun_ramadan, id_laporan: { [Op.ne]: kecualiId } },
  });
  if (ada) res.status(409).json({ message: 'Laporan tahun tersebut sudah ada.' });
  return !ada;
};

exports.list = wrap(async (req, res) => {
  const where = { id_user: req.user.id_user };
  if (req.query.search) {
    where[Op.and] = sqlWhere(cast(col('tahun_ramadan'), 'text'), { [Op.iLike]: `%${req.query.search}%` });
  }
  res.json({ data: await Laporan.findAll({ where, order: [['tahun_ramadan', 'DESC']] }) });
});

exports.detail = wrap(async (req, res) => {
  const data = await Laporan.findOne({ where: milik(req) });
  if (!data) return res.status(404).json({ message: 'Laporan tidak ditemukan.' });
  res.json({ data });
});

exports.create = wrap(async (req, res) => {
  if (!(await cekTahun(req, res))) return;
  const data = await Laporan.create({ id_user: req.user.id_user, tahun_ramadan: req.body.tahun_ramadan });
  res.status(201).json({ data });
});

exports.update = wrap(async (req, res) => {
  const data = await Laporan.findOne({ where: milik(req) });
  if (!data) return res.status(404).json({ message: 'Laporan tidak ditemukan.' });
  if (!(await cekTahun(req, res, data.id_laporan))) return;
  await data.update({ tahun_ramadan: req.body.tahun_ramadan });
  res.json({ data });
});

exports.remove = wrap(async (req, res) => {
  const n = await Laporan.destroy({ where: milik(req) });
  if (!n) return res.status(404).json({ message: 'Laporan tidak ditemukan.' });
  res.json({ message: 'Laporan dihapus.' });
});
