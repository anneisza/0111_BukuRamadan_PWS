const fs = require('fs');
const path = require('path');
const { Op } = require('sequelize');
const db = require('../models');

const Ceramah = db.Ceramah || db.ceramah;
const Puasa = db.Puasa || db.puasa;

const hapusFileLama = (fotoPath) => {
  if (!fotoPath) return;
  try {
    const relativePath = fotoPath.replace(/^\/+/, '');
    const fullPath = path.join(__dirname, '..', relativePath);
    if (fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
    }
  } catch (_) {
  }
};


const getAllCeramah = async (req, res, next) => {
  try {
    const where = { id_user: req.user.id_user };

    if (req.query.search) {
      const keyword = `%${req.query.search}%`;
      where[Op.or] = [
        { judul: { [Op.iLike]: keyword } },
        { nama_penceramah: { [Op.iLike]: keyword } },
        { nama_imam: { [Op.iLike]: keyword } },
      ];
    }
    if (req.query.tanggal) {
      where.tanggal = req.query.tanggal;
    }
    if (req.query.jenis_ceramah) {
      where.jenis_ceramah = req.query.jenis_ceramah;
    }

    const data = await Ceramah.findAll({
      where,
      order: [
        ['tanggal', 'DESC'],
        ['id_ceramah', 'DESC'],
      ],
    });

    return res.status(200).json({ data });
  } catch (error) {
    return next(error);
  }
};

const getCeramahById = async (req, res, next) => {
  try {
    const data = await Ceramah.findOne({
      where: {
        id_ceramah: req.params.id,
        id_user: req.user.id_user,
      },
    });

    if (!data) {
      return res.status(404).json({ message: 'Data ceramah tidak ditemukan.' });
    }

    return res.status(200).json({ data });
  } catch (error) {
    return next(error);
  }
};

const createCeramah = async (req, res, next) => {
  try {
    const {
      tanggal,
      jenis_ceramah,
      nama_masjid,
      nama_imam,
      nama_penceramah,
      judul,
      ringkasan,
    } = req.body;

    const catatanHarian = await Puasa.findOne({
      where: {
        id_user: req.user.id_user,
        tanggal,
      },
    });

    if (!catatanHarian) {
      if (req.file) {
        hapusFileLama(`/uploads/${req.file.filename}`);
      }
      return res.status(400).json({
        message: 'Catatan puasa dan salat pada tanggal ini harus diisi terlebih dahulu.',
      });
    }

    const foto_bukti = req.file ? `/uploads/${req.file.filename}` : null;

    const data = await Ceramah.create({
      id_user: req.user.id_user,
      tanggal,
      jenis_ceramah,
      nama_masjid: nama_masjid || null,
      nama_imam: nama_imam || null,
      nama_penceramah: nama_penceramah || null,
      judul,
      ringkasan: ringkasan || null,
      foto_bukti,
    });

    return res.status(201).json({
      message: 'Catatan ceramah berhasil disimpan.',
      data,
    });
  } catch (error) {
    if (req.file) {
      hapusFileLama(`/uploads/${req.file.filename}`);
    }
    return next(error);
  }
};

const updateCeramah = async (req, res, next) => {
  try {
    const data = await Ceramah.findOne({
      where: {
        id_ceramah: req.params.id,
        id_user: req.user.id_user,
      },
    });

    if (!data) {
      if (req.file) {
        hapusFileLama(`/uploads/${req.file.filename}`);
      }
      return res.status(404).json({ message: 'Data ceramah tidak ditemukan.' });
    }

    const tanggalBaru = req.body.tanggal ?? data.tanggal;
    if (tanggalBaru !== data.tanggal) {
      const catatanHarian = await Puasa.findOne({
        where: {
          id_user: req.user.id_user,
          tanggal: tanggalBaru,
        },
      });

      if (!catatanHarian) {
        if (req.file) {
          hapusFileLama(`/uploads/${req.file.filename}`);
        }
        return res.status(400).json({
          message: 'Catatan puasa dan salat pada tanggal ini harus diisi terlebih dahulu.',
        });
      }
    }

    const fotoLama = data.foto_bukti;
    const fotoBaru = req.file ? `/uploads/${req.file.filename}` : fotoLama;

    await data.update({
      tanggal: tanggalBaru,
      jenis_ceramah: req.body.jenis_ceramah ?? data.jenis_ceramah,
      nama_masjid:
        req.body.nama_masjid !== undefined ? req.body.nama_masjid || null : data.nama_masjid,
      nama_imam:
        req.body.nama_imam !== undefined ? req.body.nama_imam || null : data.nama_imam,
      nama_penceramah:
        req.body.nama_penceramah !== undefined
          ? req.body.nama_penceramah || null
          : data.nama_penceramah,
      judul: req.body.judul ?? data.judul,
      ringkasan:
        req.body.ringkasan !== undefined ? req.body.ringkasan || null : data.ringkasan,
      foto_bukti: fotoBaru,
    });

    if (req.file && fotoLama) {
      hapusFileLama(fotoLama);
    }

    return res.status(200).json({
      message: 'Catatan ceramah berhasil diperbarui.',
      data,
    });
  } catch (error) {
    if (req.file) {
      hapusFileLama(`/uploads/${req.file.filename}`);
    }
    return next(error);
  }
};

const deleteCeramah = async (req, res, next) => {
  try {
    const data = await Ceramah.findOne({
      where: {
        id_ceramah: req.params.id,
        id_user: req.user.id_user,
      },
    });

    if (!data) {
      return res.status(404).json({ message: 'Data ceramah tidak ditemukan.' });
    }

    const fotoLama = data.foto_bukti;
    await data.destroy();
    hapusFileLama(fotoLama);

    return res.status(200).json({
      message: 'Catatan ceramah berhasil dihapus.',
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getAllCeramah,
  getCeramahById,
  createCeramah,
  updateCeramah,
  deleteCeramah,
};
