const router = require('express').Router();
const pool = require('../config/db');
const multer = require('multer');
const path = require('path');
const { authMiddleware } = require('../middleware/auth');

const storage = multer.diskStorage({
    destination: function(req, file, cb) {
        cb(null, path.join(__dirname, '../uploads'));
    },
    filename: function(req, file, cb) {
        const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
        cb(null, 'avatar-' + unique + path.extname(file.originalname));
    },
});

const upload = multer({ storage: storage });

router.get('/:userId', async function(req, res) {
    try {
        const userResult = await pool.query(
            `SELECT u.id, u.username, u.created_at, up.avatar, up.bio
             FROM users u
             LEFT JOIN user_profiles up ON u.id = up.user_id
             WHERE u.id = $1`,
            [req.params.userId]
        );
        if (userResult.rows.length === 0) {
            return res.status(404).json({ error: 'Пользователь не найден' });
        }
        const user = userResult.rows[0];

        const postsResult = await pool.query(
            `SELECT p.id, p.title, p.created_at,
                    (SELECT image FROM post_photos WHERE post_id = p.id ORDER BY order_num LIMIT 1) AS cover
             FROM posts p
             WHERE p.author_id = $1 AND p.is_deleted = false
             ORDER BY p.created_at DESC`,
            [req.params.userId]
        );
        user.posts = postsResult.rows;

        res.json(user);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

router.put('/', authMiddleware, upload.single('avatar'), async function(req, res) {
    const { bio } = req.body;
    try {
        const profileResult = await pool.query(
            'SELECT id FROM user_profiles WHERE user_id = $1',
            [req.user.id]
        );
        if (profileResult.rows.length === 0) {
            await pool.query(
                'INSERT INTO user_profiles (user_id, bio) VALUES ($1,$2)',
                [req.user.id, bio || '']
            );
        } else if (req.file) {
            await pool.query(
                'UPDATE user_profiles SET bio = $1, avatar = $2 WHERE user_id = $3',
                [bio || '', req.file.filename, req.user.id]
            );
        } else {
            await pool.query(
                'UPDATE user_profiles SET bio = $1 WHERE user_id = $2',
                [bio || '', req.user.id]
            );
        }

        const result = await pool.query(
            `SELECT u.id, u.username, up.avatar, up.bio
             FROM users u
             LEFT JOIN user_profiles up ON u.id = up.user_id
             WHERE u.id = $1`,
            [req.user.id]
        );
        res.json(result.rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

module.exports = router;
