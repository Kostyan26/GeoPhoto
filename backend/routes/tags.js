const router = require('express').Router();
const pool = require('../config/db');
const { authMiddleware } = require('../middleware/auth');

router.get('/', async function(req, res) {
    try {
        const result = await pool.query('SELECT id, name, slug FROM tags ORDER BY name');
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

router.post('/', authMiddleware, async function(req, res) {
    const { name } = req.body;
    if (!name || !name.trim()) {
        return res.status(400).json({ error: 'Название тега пусто' });
    }
    const slug = name.trim()
        .toLowerCase()
        .replace(/\s+/g, '-')
        .replace(/[^\w-]/g, '');
    try {
        const result = await pool.query(
            `INSERT INTO tags (name, slug) VALUES ($1,$2)
             ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name
             RETURNING id, name, slug`,
            [name.trim(), slug]
        );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

module.exports = router;
