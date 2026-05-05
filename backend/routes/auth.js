const router = require('express').Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');

router.post('/register', async function(req, res) {
    const { username, email, password } = req.body;
    if (!username || !email || !password) {
        return res.status(400).json({ error: 'Заполните все поля' });
    }
    try {
        const exists = await pool.query(
            'SELECT id FROM users WHERE username = $1 OR email = $2',
            [username, email]
        );
        if (exists.rows.length > 0) {
            return res.status(400).json({ error: 'Пользователь уже существует' });
        }
        const hash = await bcrypt.hash(password, 10);
        const result = await pool.query(
            'INSERT INTO users (username, email, password_hash) VALUES ($1, $2, $3) RETURNING id, username, email, is_staff',
            [username, email, hash]
        );
        const user = result.rows[0];
        await pool.query('INSERT INTO user_profiles (user_id) VALUES ($1)', [user.id]);
        const token = jwt.sign(
            { id: user.id, username: user.username, is_staff: user.is_staff },
            process.env.JWT_SECRET,
            { expiresIn: '7d' }
        );
        res.json({ token, user });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

router.post('/login', async function(req, res) {
    const { username, password } = req.body;
    if (!username || !password) {
        return res.status(400).json({ error: 'Заполните все поля' });
    }
    try {
        const result = await pool.query(
            'SELECT id, username, email, password_hash, is_staff, is_banned FROM users WHERE username = $1',
            [username]
        );
        if (result.rows.length === 0) {
            return res.status(401).json({ error: 'Неверный логин или пароль' });
        }
        const user = result.rows[0];
        if (user.is_banned) {
            return res.status(403).json({ error: 'Аккаунт заблокирован' });
        }
        const ok = await bcrypt.compare(password, user.password_hash);
        if (!ok) {
            return res.status(401).json({ error: 'Неверный логин или пароль' });
        }
        const token = jwt.sign(
            { id: user.id, username: user.username, is_staff: user.is_staff },
            process.env.JWT_SECRET,
            { expiresIn: '7d' }
        );
        res.json({
            token,
            user: {
                id: user.id,
                username: user.username,
                email: user.email,
                is_staff: user.is_staff,
            },
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

router.get('/me', async function(req, res) {
    const header = req.headers['authorization'];
    if (!header) {
        return res.status(401).json({ error: 'Нет токена' });
    }
    const token = header.split(' ')[1];
    try {
        const data = jwt.verify(token, process.env.JWT_SECRET);
        const result = await pool.query(
            'SELECT id, username, email, is_staff, is_banned FROM users WHERE id = $1',
            [data.id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Пользователь не найден' });
        }
        const user = result.rows[0];
        if (user.is_banned) {
            return res.status(403).json({ error: 'Аккаунт заблокирован' });
        }
        res.json({ user });
    } catch (err) {
        return res.status(401).json({ error: 'Токен недействителен' });
    }
});

module.exports = router;
