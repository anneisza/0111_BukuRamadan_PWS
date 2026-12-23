const db = require('../models');

module.exports = (...roles) => async (req, res, next) => {
  try {
    const user = await db.User.findByPk(req.user.id_user);
    if (!user || !roles.includes(user.role)) {
      return res.status(403).json({ message: 'Akses ditolak.' });
    }
    return next();
  } catch (error) {
    return next(error);
  }
};
