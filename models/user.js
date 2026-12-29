module.exports = (sequelize, DataTypes) => {
  const User = sequelize.define(
    "User",
    {
      id_user: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      nama: {
        type: DataTypes.STRING(100),
        allowNull: false,
      },
      username: {
        type: DataTypes.STRING(50),
        allowNull: false,
        unique: true,
      },
      email: {
        type: DataTypes.STRING(150),
        allowNull: false,
        unique: true,
      },
      password_hash: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },
      role: {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: "siswa",
      },
    },
    {
      tableName: "user",
      freezeTableName: true,
      timestamps: false,
    },
  );

  User.associate = (models) => {
    User.hasMany(models.Puasa, { foreignKey: "id_user", as: "puasa" });
    User.hasMany(models.Ceramah, { foreignKey: "id_user", as: "ceramah" });
    User.hasMany(models.Tilawah, { foreignKey: "id_user", as: "tilawah" });
    User.hasMany(models.Amalan, { foreignKey: "id_user", as: "amalan" });
    User.hasMany(models.LaporanRamadan, {
      foreignKey: "id_user",
      as: "laporan_ramadan",
    });
  };

  return User;
};
