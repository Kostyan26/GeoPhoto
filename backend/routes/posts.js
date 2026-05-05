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
        cb(null, unique + path.extname(file.originalname));
    },
});

const upload = multer({ storage: storage });

router.get('/:id', async function(req, res) {
    try {
        const postResult = await pool.query(
            `SELECT p.*, u.username AS author_username, u.id AS author_id,
                    c.name AS category_name,
                    COUNT(DISTINCT l.id) AS likes_count
             FROM posts p
             JOIN users u ON p.author_id = u.id
             LEFT JOIN categories c ON p.category_id = c.id
             LEFT JOIN likes l ON l.post_id = p.id
             WHERE p.id = $1 AND p.is_deleted = false
             GROUP BY p.id, u.username, u.id, c.name`,
            [req.params.id]
        );
        if (postResult.rows.length === 0) {
            return res.status(404).json({ error: 'Пост не найден' });
        }
        const post = postResult.rows[0];

        // проверка лайка текущего пользователя
        let userLiked = false;
        const authHeader = req.headers['authorization'];
        if (authHeader) {
            try {
                const jwt = require('jsonwebtoken');
                const token = authHeader.split(' ')[1];
                const decoded = jwt.verify(token, process.env.JWT_SECRET);
                const likeCheck = await pool.query(
                    'SELECT id FROM likes WHERE user_id = $1 AND post_id = $2',
                    [decoded.id, req.params.id]
                );
                userLiked = likeCheck.rows.length > 0;
            } catch (err) {}
        }
        post.user_liked = userLiked;

        const photosResult = await pool.query(
            'SELECT id, image, is_cover, order_num FROM post_photos WHERE post_id = $1 ORDER BY order_num',
            [req.params.id]
        );

        const tagsResult = await pool.query(
            `SELECT t.id, t.name, t.slug FROM tags t
             JOIN post_tags pt ON t.id = pt.tag_id
             WHERE pt.post_id = $1`,
            [req.params.id]
        );

        post.photos = photosResult.rows;
        post.tags = tagsResult.rows;

        res.json(post);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

router.post('/', authMiddleware, upload.array('photos', 10), async function(req, res) {
    const {
        title, description, category_id,
        latitude, longitude,
        camera_model, iso, shutter_speed, aperture, focal_length, shot_at,
        tags,
    } = req.body;

    if (!title || !latitude || !longitude) {
        return res.status(400).json({ error: 'Заполните обязательные поля' });
    }

    try {
        const result = await pool.query(
            `INSERT INTO posts
                (author_id, title, description, category_id, latitude, longitude,
                 camera_model, iso, shutter_speed, aperture, focal_length, shot_at)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
             RETURNING id`,
            [
                req.user.id,
                title,
                description || '',
                category_id || null,
                latitude,
                longitude,
                camera_model || '',
                iso || null,
                shutter_speed || '',
                aperture || '',
                focal_length || '',
                shot_at || null,
            ]
        );
        const postId = result.rows[0].id;

        if (req.files && req.files.length > 0) {
            for (let i = 0; i < req.files.length; i++) {
                const isCover = (i === 0);
                await pool.query(
                    'INSERT INTO post_photos (post_id, image, is_cover, order_num) VALUES ($1,$2,$3,$4)',
                    [postId, req.files[i].filename, isCover, i]
                );
            }
        }

        if (tags) {
            const tagList = Array.isArray(tags) ? tags : [tags];
            for (let i = 0; i < tagList.length; i++) {
                await pool.query(
                    'INSERT INTO post_tags (post_id, tag_id) VALUES ($1,$2) ON CONFLICT DO NOTHING',
                    [postId, tagList[i]]
                );
            }
        }

        res.status(201).json({ id: postId });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

router.put('/:id', authMiddleware, async function(req, res) {
    const {
        title, description, category_id,
        latitude, longitude,
        camera_model, iso, shutter_speed, aperture, focal_length, shot_at,
        tags,
    } = req.body;

    if (!title) {
        return res.status(400).json({ error: 'Название обязательно' });
    }

    try {
        const checkResult = await pool.query(
            'SELECT author_id FROM posts WHERE id = $1 AND is_deleted = false',
            [req.params.id]
        );
        if (checkResult.rows.length === 0) {
            return res.status(404).json({ error: 'Пост не найден' });
        }
        if (req.user.id !== checkResult.rows[0].author_id && !req.user.is_staff) {
            return res.status(403).json({ error: 'Нет прав' });
        }

        await pool.query(
            `UPDATE posts SET
                title=$1, description=$2, category_id=$3,
                latitude=$4, longitude=$5,
                camera_model=$6, iso=$7, shutter_speed=$8, aperture=$9, focal_length=$10, shot_at=$11
             WHERE id=$12`,
            [
                title,
                description || '',
                category_id || null,
                latitude,
                longitude,
                camera_model || '',
                iso || null,
                shutter_speed || '',
                aperture || '',
                focal_length || '',
                shot_at || null,
                req.params.id,
            ]
        );

        await pool.query('DELETE FROM post_tags WHERE post_id = $1', [req.params.id]);
        if (tags && tags.length > 0) {
            const tagList = Array.isArray(tags) ? tags : [tags];
            for (let i = 0; i < tagList.length; i++) {
                await pool.query(
                    'INSERT INTO post_tags (post_id, tag_id) VALUES ($1,$2) ON CONFLICT DO NOTHING',
                    [req.params.id, tagList[i]]
                );
            }
        }

        res.json({ success: true });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

router.delete('/:id', authMiddleware, async function(req, res) {
    try {
        const result = await pool.query(
            'SELECT author_id FROM posts WHERE id = $1',
            [req.params.id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Пост не найден' });
        }
        const post = result.rows[0];
        if (req.user.id !== post.author_id && !req.user.is_staff) {
            return res.status(403).json({ error: 'Нет прав' });
        }
        await pool.query('UPDATE posts SET is_deleted = true WHERE id = $1', [req.params.id]);
        res.json({ success: true });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

module.exports = router;
