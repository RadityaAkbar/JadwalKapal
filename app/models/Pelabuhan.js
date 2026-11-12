const { DataTypes } = require('sequelize');
const sequelize = require('../../config/db');

const Pelabuhan = sequelize.define('Pelabuhan', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    nama_pelabuhan: {
        type: DataTypes.STRING,
        allowNull: false
    },
    kota: {
        type: DataTypes.STRING,
        allowNull: false
    },
    latitude: {
        type: DataTypes.DOUBLE,
        allowNull: true
    },
    longitude: {
        type: DataTypes.DOUBLE,
        allowNull: true
    }
}, {
    tableName: 'pelabuhan',
    timestamps: false
});

module.exports = Pelabuhan;
