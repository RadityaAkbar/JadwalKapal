const Jadwal = require('../models/Jadwal');
const Kapal = require('../models/Kapal');
const Pelabuhan = require('../models/Pelabuhan');
const { Op } = require('sequelize');

exports.getAllJadwal = async (req, res) => {
    try {
        const { search, status, asal, tujuan, tanggal } = req.query;
        const whereClause = {};

        if (status) {
            whereClause.status = status;
        }

        if (asal) {
            whereClause.pelabuhan_asal_id = asal;
        }

        if (tujuan) {
            whereClause.pelabuhan_tujuan_id = tujuan;
        }

        if (tanggal) {
            // Filter tanggal keberangkatan
            const startOfDay = new Date(`${tanggal}T00:00:00.000Z`);
            const endOfDay = new Date(`${tanggal}T23:59:59.999Z`);
            whereClause.waktu_berangkat = {
                [Op.between]: [startOfDay, endOfDay]
            };
        }

        const jadwal = await Jadwal.findAll({
            where: whereClause,
            include: [
                { model: Kapal },
                { model: Pelabuhan, as: 'PelabuhanAsal' },
                { model: Pelabuhan, as: 'PelabuhanTujuan' }
            ],
            order: [['waktu_berangkat', 'ASC']]
        });

        // Filter search term jika ada nama kapal atau kota
        let filtered = jadwal;
        if (search) {
            const term = search.toLowerCase();
            filtered = jadwal.filter(j => 
                (j.Kapal && j.Kapal.nama_kapal.toLowerCase().includes(term)) ||
                (j.PelabuhanAsal && j.PelabuhanAsal.nama_pelabuhan.toLowerCase().includes(term)) ||
                (j.PelabuhanTujuan && j.PelabuhanTujuan.nama_pelabuhan.toLowerCase().includes(term))
            );
        }

        res.json(filtered);
    } catch (error) {
        console.error('Error fetching schedules:', error);
        res.status(500).json({ message: error.message });
    }
};

exports.createJadwal = async (req, res) => {
    try {
        const { kapal_id, pelabuhan_asal_id, pelabuhan_tujuan_id, waktu_berangkat, waktu_tiba, status, voy, call_number, rute_tujuan, tiba_dari } = req.body;
        
        if (!kapal_id || !pelabuhan_asal_id || !pelabuhan_tujuan_id || !waktu_berangkat || !waktu_tiba) {
            return res.status(400).json({ message: 'Semua bidang jadwal wajib diisi' });
        }

        const baru = await Jadwal.create({
            kapal_id,
            pelabuhan_asal_id,
            pelabuhan_tujuan_id,
            waktu_berangkat,
            waktu_tiba,
            voy: voy || null,
            call_number: call_number || null,
            rute_tujuan: rute_tujuan || null,
            tiba_dari: tiba_dari || null,
            status: status || 'Terjadwal'
        });

        const created = await Jadwal.findByPk(baru.id, {
            include: [
                { model: Kapal },
                { model: Pelabuhan, as: 'PelabuhanAsal' },
                { model: Pelabuhan, as: 'PelabuhanTujuan' }
            ]
        });

        res.status(201).json(created);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.updateJadwal = async (req, res) => {
    try {
        const { id } = req.params;
        const { kapal_id, pelabuhan_asal_id, pelabuhan_tujuan_id, status, waktu_berangkat, waktu_tiba, voy, call_number, rute_tujuan, tiba_dari } = req.body;

        const updateData = {};
        if (kapal_id !== undefined) updateData.kapal_id = kapal_id;
        if (pelabuhan_asal_id !== undefined) updateData.pelabuhan_asal_id = pelabuhan_asal_id;
        if (pelabuhan_tujuan_id !== undefined) updateData.pelabuhan_tujuan_id = pelabuhan_tujuan_id;
        if (status) updateData.status = status;
        if (waktu_berangkat) updateData.waktu_berangkat = waktu_berangkat;
        if (waktu_tiba) updateData.waktu_tiba = waktu_tiba;
        if (voy !== undefined) updateData.voy = voy;
        if (call_number !== undefined) updateData.call_number = call_number;
        if (rute_tujuan !== undefined) updateData.rute_tujuan = rute_tujuan;
        if (tiba_dari !== undefined) updateData.tiba_dari = tiba_dari;

        await Jadwal.update(updateData, { where: { id } });

        const updated = await Jadwal.findByPk(id, {
            include: [
                { model: Kapal },
                { model: Pelabuhan, as: 'PelabuhanAsal' },
                { model: Pelabuhan, as: 'PelabuhanTujuan' }
            ]
        });

        res.json(updated);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.deleteJadwal = async (req, res) => {
    try {
        const { id } = req.params;
        await Jadwal.destroy({ where: { id } });
        res.json({ message: 'Jadwal berhasil dihapus' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
