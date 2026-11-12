const { DataTypes } = require('sequelize');
const sequelize = require('../../config/db');

const Kapal = sequelize.define('Kapal', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    nama_kapal: {
        type: DataTypes.STRING,
        allowNull: false
    },
    jenis_kapal: {
        type: DataTypes.STRING,
        allowNull: false
    },
    kapasitas: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    tracking_url: {
        type: DataTypes.STRING(500),
        allowNull: true
    },
    mmsi: {
        type: DataTypes.STRING,
        allowNull: true
    },
    call_sign: {
        type: DataTypes.STRING,
        allowNull: true
    },
    latitude: {
        type: DataTypes.DOUBLE,
        allowNull: true
    },
    longitude: {
        type: DataTypes.DOUBLE,
        allowNull: true
    },
    kecepatan: {
        type: DataTypes.FLOAT,
        defaultValue: 0
    },
    arah: {
        type: DataTypes.FLOAT,
        defaultValue: 0
    },
    status_navigasi: {
        type: DataTypes.STRING,
        defaultValue: 'Moored'
    },
    terakhir_update: {
        type: DataTypes.DATE,
        allowNull: true
    }
}, {
    tableName: 'kapal',
    timestamps: false
});

module.exports = Kapal;
