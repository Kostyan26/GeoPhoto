const router = require('express').Router();
const pool = require('../config/db');
const { authMiddleware, staffMiddleware } = require('../middleware/auth');

router.get('/stats', authMiddleware, staffMiddleware, async function(req, res) {
    try {
        const users = await pool.query('SELECT COUNT(*) FROM users');
        const posts = await pool.query('SELECT COUNT(*) FROM posts WHERE is_deleted = false');
        const comments = await pool.query('SELECT COUNT(*) FROM comments WHERE is_deleted = false');
        const likes = await pool.query('SELECT COUNT(*) FROM likes');
        res.json({
            users: parseInt(users.rows[0].count),
            posts: parseInt(posts.rows[0].count),
            comments: parseInt(comments.rows[0].count),
            likes: parseInt(likes.rows[0].count),
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

router.get('/users', authMiddleware, staffMiddleware, async function(req, res) {
    try {
        const result = await pool.query(
            'SELECT id, username, email, is_staff, is_banned, created_at FROM users ORDER BY created_at DESC'
        );
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

router.post('/users/:id/ban', authMiddleware, staffMiddleware, async function(req, res) {
    try {
        const result = await pool.query(
            'SELECT id, is_banned FROM users WHERE id = $1',
            [req.params.id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Пользователь не найден' });
        }
        const user = result.rows[0];
        const newBanned = !user.is_banned;
        await pool.query('UPDATE users SET is_banned = $1 WHERE id = $2', [newBanned, req.params.id]);
        res.json({ is_banned: newBanned });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

router.get('/posts', authMiddleware, staffMiddleware, async function(req, res) {
    try {
        const result = await pool.query(
            `SELECT p.id, p.title, p.created_at, p.is_deleted,
                    u.username AS author
             FROM posts p
             JOIN users u ON p.author_id = u.id
             ORDER BY p.created_at DESC
             LIMIT 100`
        );
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

router.get('/comments', authMiddleware, staffMiddleware, async function(req, res) {
    try {
        const result = await pool.query(
            `SELECT c.id, c.text, c.created_at,
                    u.username AS author,
                    p.id AS post_id, p.title AS post_title
             FROM comments c
             JOIN users u ON c.author_id = u.id
             JOIN posts p ON c.post_id = p.id
             WHERE c.is_deleted = false
             ORDER BY c.created_at DESC
             LIMIT 100`
        );
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

router.delete('/comments/:id', authMiddleware, staffMiddleware, async function(req, res) {
    try {
        await pool.query('UPDATE comments SET is_deleted = true WHERE id = $1', [req.params.id]);
        res.json({ success: true });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

router.post('/users/:id/reset-password', authMiddleware, staffMiddleware, async function(req, res) {
    const { new_password } = req.body;
    if (!new_password || new_password.length < 6) {
        return res.status(400).json({ error: 'Пароль должен быть не менее 6 символов' });
    }
    try {
        const bcrypt = require('bcrypt');
        const hash = await bcrypt.hash(new_password, 10);
        await pool.query('UPDATE users SET password_hash = $1 WHERE id = $2', [hash, req.params.id]);
        res.json({ success: true });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

module.exports = router;
