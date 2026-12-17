require('dotenv').config();
const express = require('express');
const cors = require('cors');
const sequelize = require('./config/db');

// Import models
require('./app/models/Admin');
require('./app/models/Jadwal'); // memuat Kapal & Pelabuhan juga

// Import routes
const authRoutes = require('./routes/authRoutes');
const kapalRoutes = require('./routes/kapalRoutes');
const pelabuhanRoutes = require('./routes/pelabuhanRoutes');
const jadwalRoutes = require('./routes/jadwalRoutes');

const app = express();

// Middleware CORS: mengizinkan origin dari FRONTEND_URL (atau semua origin jika belum diset)
const allowedOrigins = [
    'http://localhost:5173',
    'http://localhost:3000',
    process.env.FRONTEND_URL
].filter(Boolean);

app.use(cors({
    origin: function (origin, callback) {
        if (!process.env.FRONTEND_URL || !origin || allowedOrigins.includes(origin) || origin.endsWith('.vercel.app')) {
            callback(null, true);
        } else {
            callback(null, true);
        }
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    credentials: true
}));
app.use(express.json());

// Endpoint cek status server (Health Check)
app.get('/', (req, res) => {
    res.json({ status: 'OK', message: 'API Sistem Informasi Jadwal Kapal aktif.' });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/kapal', kapalRoutes);
app.use('/api/pelabuhan', pelabuhanRoutes);
app.use('/api/jadwal', jadwalRoutes);

const PORT = process.env.PORT || 5000;

// Hanya jalankan app.listen() saat development/non-production (Vercel memakai export module.exports = app)
if (process.env.NODE_ENV !== 'production') {
    sequelize.authenticate()
        .then(() => {
            console.log('Database connected successfully.');
            return sequelize.sync();
        })
        .then(() => {
            app.listen(PORT, '0.0.0.0', () => {
                console.log(`Server is running on port ${PORT}`);
            });
        })
        .catch(err => {
            console.error('Unable to connect to the database:', err);
            console.log('\n--- PERHATIAN: Database belum berjalan atau belum ada ---');
            console.log('Pastikan MySQL server sudah berjalan dan database "jadwal_kapal_db" telah dibuat.');

            app.listen(PORT, '0.0.0.0', () => {
                console.log(`Server started on port ${PORT}, but Database is offline.`);
            });
        });
}

module.exports = app;
