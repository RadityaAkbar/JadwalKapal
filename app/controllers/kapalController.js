const Kapal = require('../models/Kapal');

// Mendapatkan semua kapal
exports.getAllKapal = async (req, res) => {
    try {
        const kapal = await Kapal.findAll();
        res.json(kapal);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Menambahkan kapal baru
exports.createKapal = async (req, res) => {
    try {
        const { nama_kapal, jenis_kapal, kapasitas, tracking_url } = req.body;
        if (!nama_kapal || !jenis_kapal || !kapasitas) {
            return res.status(400).json({ message: 'Semua bidang wajib diisi' });
        }

        // Jika tracking_url tidak diisi, buatkan link otomatis pencarian VesselFinder
        const finalUrl = tracking_url && tracking_url.trim() !== ''
            ? tracking_url.trim()
            : `https://www.vesselfinder.com/vessels?name=${encodeURIComponent(nama_kapal)}`;

        const kapalBaru = await Kapal.create({ 
            nama_kapal, 
            jenis_kapal, 
            kapasitas,
            tracking_url: finalUrl 
        });
        res.status(201).json(kapalBaru);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Mengubah/Update kapal (termasuk link tracking VesselFinder)
exports.updateKapal = async (req, res) => {
    try {
        const { id } = req.params;
        const { nama_kapal, jenis_kapal, kapasitas, tracking_url } = req.body;

        const updateData = {};
        if (nama_kapal) updateData.nama_kapal = nama_kapal;
        if (jenis_kapal) updateData.jenis_kapal = jenis_kapal;
        if (kapasitas) updateData.kapasitas = kapasitas;
        if (tracking_url !== undefined) {
            updateData.tracking_url = tracking_url.trim() !== ''
                ? tracking_url.trim()
                : `https://www.vesselfinder.com/vessels?name=${encodeURIComponent(nama_kapal || '')}`;
        }

        await Kapal.update(updateData, { where: { id } });
        const updated = await Kapal.findByPk(id);
        res.json(updated);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Menghapus kapal
exports.deleteKapal = async (req, res) => {
    try {
        const { id } = req.params;
        await Kapal.destroy({ where: { id } });
        res.json({ message: 'Kapal berhasil dihapus' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
