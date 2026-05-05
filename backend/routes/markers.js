const router = require('express').Router();
const pool = require('../config/db');

router.get('/', async function(req, res) {
    const { category, min_likes, tag, search } = req.query;

    let query = `
        SELECT
            p.id,
            p.title,
            p.latitude,
            p.longitude,
            u.username AS author,
            COUNT(DISTINCT l.id) AS likes,
            (
                SELECT image FROM post_photos
                WHERE post_id = p.id
                ORDER BY order_num
                LIMIT 1
            ) AS cover_image
        FROM posts p
        JOIN users u ON p.author_id = u.id
        LEFT JOIN likes l ON l.post_id = p.id
        WHERE p.is_deleted = false
    `;

    const params = [];
    let idx = 1;

    if (category) {
        query += ` AND p.category_id = (SELECT id FROM categories WHERE slug = $${idx})`;
        params.push(category);
        idx++;
    }

    if (tag) {
        query += ` AND p.id IN (
            SELECT pt.post_id FROM post_tags pt
            JOIN tags t ON pt.tag_id = t.id
            WHERE t.slug = $${idx}
        )`;
        params.push(tag);
        idx++;
    }

    if (search) {
        query += ` AND (p.title ILIKE $${idx} OR p.description ILIKE $${idx})`;
        params.push('%' + search + '%');
        idx++;
    }

    query += ' GROUP BY p.id, p.title, p.latitude, p.longitude, u.username';

    if (min_likes) {
        query += ` HAVING COUNT(DISTINCT l.id) >= $${idx}`;
        params.push(parseInt(min_likes));
        idx++;
    }

    try {
        const result = await pool.query(query, params);
        const data = [];
        for (let i = 0; i < result.rows.length; i++) {
            const row = result.rows[i];
            data.push({
                id: row.id,
                title: row.title,
                lat: parseFloat(row.latitude),
                lon: parseFloat(row.longitude),
                author: row.author,
                likes: parseInt(row.likes),
                cover_url: row.cover_image ? '/uploads/' + row.cover_image : '',
            });
        }
        res.json(data);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

module.exports = router;
