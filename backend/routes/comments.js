const router = require('express').Router();
const pool = require('../config/db');
const { authMiddleware } = require('../middleware/auth');

router.get('/posts/:postId/comments', async function(req, res) {
    try {
        const result = await pool.query(
            `SELECT c.id, c.text, c.created_at, c.parent_id,
                    u.id AS author_id, u.username AS author_username
             FROM comments c
             JOIN users u ON c.author_id = u.id
             WHERE c.post_id = $1 AND c.is_deleted = false AND c.parent_id IS NULL
             ORDER BY c.created_at ASC`,
            [req.params.postId]
        );
        const comments = result.rows;

        for (let i = 0; i < comments.length; i++) {
            const repliesResult = await pool.query(
                `SELECT c.id, c.text, c.created_at, c.parent_id,
                        u.id AS author_id, u.username AS author_username
                 FROM comments c
                 JOIN users u ON c.author_id = u.id
                 WHERE c.parent_id = $1 AND c.is_deleted = false
                 ORDER BY c.created_at ASC`,
                [comments[i].id]
            );
            comments[i].replies = repliesResult.rows;
        }

        res.json(comments);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

router.post('/posts/:postId/comments', authMiddleware, async function(req, res) {
    const { text, parent_id } = req.body;
    if (!text || !text.trim()) {
        return res.status(400).json({ error: 'Текст комментария пуст' });
    }
    try {
        const result = await pool.query(
            `INSERT INTO comments (post_id, author_id, parent_id, text)
             VALUES ($1,$2,$3,$4)
             RETURNING id, text, created_at, parent_id`,
            [req.params.postId, req.user.id, parent_id || null, text.trim()]
        );
        const comment = result.rows[0];
        comment.author_username = req.user.username;
        comment.author_id = req.user.id;
        comment.replies = [];
        res.status(201).json(comment);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

router.delete('/comments/:id', authMiddleware, async function(req, res) {
    try {
        const result = await pool.query(
            'SELECT author_id FROM comments WHERE id = $1',
            [req.params.id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Комментарий не найден' });
        }
        const comment = result.rows[0];
        if (req.user.id !== comment.author_id && !req.user.is_staff) {
            return res.status(403).json({ error: 'Нет прав' });
        }
        await pool.query('UPDATE comments SET is_deleted = true WHERE id = $1', [req.params.id]);
        res.json({ success: true });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

module.exports = router;
