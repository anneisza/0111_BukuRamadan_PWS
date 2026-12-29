const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { Op } = require("sequelize");
const db = require("../models");

const User = db.User || db.user;

const register = async (req, res, next) => {
  try {
    const { nama, username, email, password } = req.body;

    const existingUser = await User.findOne({
      where: {
        [Op.or]: [{ email }, { username }],
      },
    });

    if (existingUser) {
      return res.status(409).json({
        message: "Email atau username sudah terdaftar.",
      });
    }

    const password_hash = await bcrypt.hash(password, 10);

    const newUser = await User.create({
      nama,
      username,
      email,
      password_hash,
      role: "siswa",
    });

    return res.status(201).json({
      message: "Registrasi berhasil.",
      data: {
        id_user: newUser.id_user,
        nama: newUser.nama,
        username: newUser.username,
        email: newUser.email,
        role: newUser.role,
      },
    });
  } catch (error) {
    return next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const loginKey = req.body.identifier || req.body.loginKey;
    const { password } = req.body;

    if (!loginKey || !password) {
      return res.status(400).json({
        message: "Identifier dan password wajib diisi.",
      });
    }

    const user = await User.findOne({
      where: {
        [Op.or]: [{ email: loginKey }, { username: loginKey }],
      },
    });

    if (!user) {
      return res.status(401).json({
        message: "Email/username atau password salah.",
      });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password_hash);

    if (!isPasswordValid) {
      return res.status(401).json({
        message: "Email/username atau password salah.",
      });
    }

    const payload = {
      id_user: user.id_user,
      username: user.username,
      role: user.role || "siswa",
    };

    const accessToken = jwt.sign(payload, process.env.JWT_ACCESS_SECRET, {
      expiresIn: process.env.JWT_ACCESS_EXPIRES || "15m",
    });

    const refreshToken = jwt.sign(payload, process.env.JWT_REFRESH_SECRET, {
      expiresIn: process.env.JWT_REFRESH_EXPIRES || "7d",
    });

    return res.status(200).json({
      message: "Login berhasil.",
      accessToken,
      refreshToken,
      data: {
        id_user: user.id_user,
        nama: user.nama,
        username: user.username,
        email: user.email,
        role: payload.role,
      },
    });
  } catch (error) {
    return next(error);
  }
};

const refresh = async (req, res) => {
  const { refreshToken } = req.body || {};

  if (!refreshToken) {
    return res.status(401).json({
      message: "Refresh token wajib dikirim.",
    });
  }

  try {
    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);

    const accessToken = jwt.sign(
      {
        id_user: decoded.id_user,
        username: decoded.username,
        role: decoded.role || "siswa",
      },
      process.env.JWT_ACCESS_SECRET,
      { expiresIn: process.env.JWT_ACCESS_EXPIRES || "15m" },
    );

    return res.status(200).json({
      message: "Access token berhasil diperbarui.",
      accessToken,
    });
  } catch (error) {
    return res.status(401).json({
      message: "Refresh token tidak valid atau telah kedaluwarsa.",
    });
  }
};

const me = async (req, res, next) => {
  try {
    const user = await User.findByPk(req.user.id_user, {
      attributes: ["id_user", "nama", "username", "email", "role"],
    });

    if (!user) {
      return res.status(404).json({
        message: "User tidak ditemukan.",
      });
    }

    return res.status(200).json({
      data: user,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  register,
  login,
  refresh,
  me,
};
