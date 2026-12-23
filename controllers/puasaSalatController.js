const { Op } = require('sequelize');
const db = require('../models');

const Puasa = db.Puasa || db.puasa;
const Salat = db.Salat || db.salat;

const mapSalatRows = (id_puasa, salatList = []) =>
  salatList.map((item) => ({
    id_puasa,
    jenis_salat: item.jenis_salat,
    nama_salat: item.nama_salat,
    terlaksana: item.terlaksana,
    cara_pelaksanaan: item.terlaksana ? item.cara_pelaksanaan || null : null,
    alasan_tidak_salat: item.terlaksana ? null : item.alasan_tidak_salat || null,
  }));

const getAllPuasa = async (req, res, next) => {
  try {
    const where = { id_user: req.user.id_user };

    if (req.query.tanggal) {
      where.tanggal = req.query.tanggal;
    } else if (req.query.dari && req.query.sampai) {
      where.tanggal = { [Op.between]: [req.query.dari, req.query.sampai] };
    } else if (req.query.dari) {
      where.tanggal = { [Op.gte]: req.query.dari };
    } else if (req.query.sampai) {
      where.tanggal = { [Op.lte]: req.query.sampai };
    }

    if (req.query.status_puasa !== undefined) {
      where.status_puasa = req.query.status_puasa === 'true';
    }

    if (req.query.search) {
      where.alasan_tidak_puasa = { [Op.iLike]: `%${req.query.search}%` };
    }

    const puasaList = await Puasa.findAll({
      where,
      order: [['tanggal', 'ASC']],
    });

    const data = await Promise.all(
      puasaList.map(async (p) => {
        const salat = await Salat.findAll({
          where: { id_puasa: p.id_puasa },
          order: [['id_salat', 'ASC']],
        });
        return { ...p.toJSON(), salat };
      })
    );

    return res.status(200).json({ data });
  } catch (error) {
    return next(error);
  }
};

const getPuasaById = async (req, res, next) => {
  try {
    const puasa = await Puasa.findOne({
      where: {
        id_puasa: req.params.id,
        id_user: req.user.id_user,
      },
    });

    if (!puasa) {
      return res.status(404).json({ message: 'Data puasa tidak ditemukan.' });
    }

    const salat = await Salat.findAll({
      where: { id_puasa: puasa.id_puasa },
      order: [['id_salat', 'ASC']],
    });

    return res.status(200).json({
      data: { ...puasa.toJSON(), salat },
    });
  } catch (error) {
    return next(error);
  }
};

const createPuasa = async (req, res, next) => {
  try {
    const { tanggal, status_puasa, alasan_tidak_puasa, salat = [] } = req.body;

    const existing = await Puasa.findOne({
      where: {
        id_user: req.user.id_user,
        tanggal,
      },
    });

    if (existing) {
      return res.status(409).json({
        message: 'Catatan puasa dan salat pada tanggal tersebut sudah ada.',
      });
    }

    const result = await db.sequelize.transaction(async (t) => {
      const puasa = await Puasa.create(
        {
          id_user: req.user.id_user,
          tanggal,
          status_puasa,
          alasan_tidak_puasa: status_puasa ? null : alasan_tidak_puasa || null,
        },
        { transaction: t }
      );

      const salatRows = mapSalatRows(puasa.id_puasa, salat);
      const savedSalat =
        salatRows.length > 0
          ? await Salat.bulkCreate(salatRows, { transaction: t })
          : [];

      return { ...puasa.toJSON(), salat: savedSalat };
    });

    return res.status(201).json({
      message: 'Catatan puasa dan salat berhasil disimpan.',
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};

const updatePuasa = async (req, res, next) => {
  try {
    const puasa = await Puasa.findOne({
      where: {
        id_puasa: req.params.id,
        id_user: req.user.id_user,
      },
    });

    if (!puasa) {
      return res.status(404).json({ message: 'Data puasa tidak ditemukan.' });
    }

    const tanggalBaru = req.body.tanggal ?? puasa.tanggal;
    const statusBaru = req.body.status_puasa ?? puasa.status_puasa;
    const alasanBaru = statusBaru
      ? null
      : (req.body.alasan_tidak_puasa ?? puasa.alasan_tidak_puasa);

    if (statusBaru === false && !alasanBaru) {
      return res.status(400).json({
        message: 'Alasan tidak puasa wajib diisi jika memilih Tidak.',
      });
    }

    const result = await db.sequelize.transaction(async (t) => {
      await puasa.update(
        {
          tanggal: tanggalBaru,
          status_puasa: statusBaru,
          alasan_tidak_puasa: alasanBaru,
        },
        { transaction: t }
      );

      if (Array.isArray(req.body.salat)) {
        const existingSalat = await Salat.findAll({
          where: { id_puasa: puasa.id_puasa },
          transaction: t,
        });

        const makeKey = (item) =>
          `${item.jenis_salat.toLowerCase()}::${item.nama_salat.toLowerCase()}`;

        const existingMap = new Map(existingSalat.map((row) => [makeKey(row), row]));
        const keptIds = new Set();

        for (const item of req.body.salat) {
          const key = makeKey(item);
          const payload = {
            jenis_salat: item.jenis_salat,
            nama_salat: item.nama_salat,
            terlaksana: item.terlaksana,
            cara_pelaksanaan: item.terlaksana ? item.cara_pelaksanaan || null : null,
            alasan_tidak_salat: item.terlaksana ? null : item.alasan_tidak_salat || null,
          };

          const found = existingMap.get(key);
          if (found) {
            await found.update(payload, { transaction: t });
            keptIds.add(found.id_salat);
          } else {
            const created = await Salat.create(
              { id_puasa: puasa.id_puasa, ...payload },
              { transaction: t }
            );
            keptIds.add(created.id_salat);
          }
        }

        const idsToDelete = existingSalat
          .filter((row) => !keptIds.has(row.id_salat))
          .map((row) => row.id_salat);

        if (idsToDelete.length > 0) {
          await Salat.destroy({
            where: { id_salat: idsToDelete },
            transaction: t,
          });
        }
      }

      const salat = await Salat.findAll({
        where: { id_puasa: puasa.id_puasa },
        order: [['id_salat', 'ASC']],
        transaction: t,
      });

      return { ...puasa.toJSON(), salat };
    });

    return res.status(200).json({
      message: 'Catatan puasa dan salat berhasil diperbarui.',
      data: result,
    });
  } catch (error) {
    if (error.name === 'SequelizeUniqueConstraintError') {
      return res.status(409).json({
        message: 'Catatan puasa dan salat pada tanggal tersebut sudah ada.',
      });
    }
    return next(error);
  }
};

const deletePuasa = async (req, res, next) => {
  try {
    const deleted = await Puasa.destroy({
      where: {
        id_puasa: req.params.id,
        id_user: req.user.id_user,
      },
    });

    if (!deleted) {
      return res.status(404).json({ message: 'Data puasa tidak ditemukan.' });
    }

    return res.status(200).json({
      message: 'Catatan puasa dan salat berhasil dihapus.',
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getAllPuasa,
  getPuasaById,
  createPuasa,
  updatePuasa,
  deletePuasa,
};
