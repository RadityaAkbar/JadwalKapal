const { Sequelize } = require('sequelize');
require('dotenv').config();

const isTiDB = process.env.DB_HOST && process.env.DB_HOST.includes('tidbcloud.com');

const sequelize = new Sequelize(
    process.env.DB_NAME,
    process.env.DB_USER,
    process.env.DB_PASSWORD,
    {
        host: process.env.DB_HOST,
        port: Number(process.env.DB_PORT) || 3306,
        dialect: 'mysql',
        logging: false,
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
