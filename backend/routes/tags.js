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
    // \p{L} и \p{N} с флагом u захватывают кириллицу и любые unicode-буквы
    let slug = name.trim()
        .toLowerCase()
        .replace(/\s+/g, '-')
        .replace(/[^\p{L}\p{N}-]/gu, '');

    if (!slug) {
        slug = 'tag-' + Date.now();
    }

    try {
        const result = await pool.query(
            `INSERT INTO tags (name, slug) VALUES ($1,$2)
             ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name
             RETURNING id, name, slug`,
            [name.trim(), slug]
        );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        if (err.code === '23505') {
            // конфликт слага — добавляем суффикс
            try {
                const result2 = await pool.query(
                    `INSERT INTO tags (name, slug) VALUES ($1,$2)
                     ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name
                     RETURNING id, name, slug`,
                    [name.trim(), slug + '-' + Date.now()]
                );
                return res.status(201).json(result2.rows[0]);
            } catch (err2) {
                return res.status(500).json({ error: 'Ошибка при создании тега' });
            }
        }
        console.error(err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

module.exports = router;
