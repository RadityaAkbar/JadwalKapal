const express = require('express');
const router = express.Router();
const trackingController = require('../app/controllers/trackingController');

// Pelacakan jadwal & kapal spesifik
router.get('/jadwal/:id', trackingController.getJadwalTracking);

// Pelacakan seluruh armada kapal aktif untuk peta radar maritim
router.get('/live', trackingController.getAllLiveTracking);

module.exports = router;
