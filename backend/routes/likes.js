const router = require('express').Router();
const pool = require('../config/db');
const { authMiddleware } = require('../middleware/auth');

router.post('/:postId/like', authMiddleware, async function(req, res) {
    try {
        const exists = await pool.query(
            'SELECT id FROM likes WHERE user_id = $1 AND post_id = $2',
            [req.user.id, req.params.postId]
        );

        let liked;
        if (exists.rows.length > 0) {
            await pool.query(
                'DELETE FROM likes WHERE user_id = $1 AND post_id = $2',
                [req.user.id, req.params.postId]
            );
            liked = false;
        } else {
            await pool.query(
                'INSERT INTO likes (user_id, post_id) VALUES ($1,$2)',
                [req.user.id, req.params.postId]
            );
            liked = true;
        }

        const countResult = await pool.query(
            'SELECT COUNT(*) FROM likes WHERE post_id = $1',
            [req.params.postId]
        );
        const count = parseInt(countResult.rows[0].count);

        res.json({ liked, count });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

module.exports = router;
