const router = require('express').Router();
const pool = require('../config/db');

router.get('/', async function(req, res) {
    try {
        const result = await pool.query('SELECT id, name, slug FROM categories ORDER BY name');
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

module.exports = router;
