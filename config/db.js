const { Sequelize } = require('sequelize');
const mysql2 = require('mysql2');
require('dotenv').config();

const isTiDB = process.env.DB_HOST && process.env.DB_HOST.includes('tidbcloud.com');

const sequelize = new Sequelize(
    process.env.DB_NAME || 'jadwal_kapal_db',
    process.env.DB_USER || 'root',
    process.env.DB_PASSWORD || '',
    {
        host: process.env.DB_HOST || 'localhost',
        port: Number(process.env.DB_PORT) || 3306,
        dialect: 'mysql',
        dialectModule: mysql2,
        logging: false,
        pool: {
            max: 2,
            min: 0,
            acquire: 30000,
            idle: 10000
        },
        dialectOptions: isTiDB
            ? {
                ssl: {
                    minVersion: 'TLSv1.2',
                    rejectUnauthorized: true,
                },
            }
            : {},
    }
);

module.exports = sequelize;
