const jwt = require('jsonwebtoken');

function authMiddleware(req, res, next) {
    const header = req.headers['authorization'];
    if (!header) {
        return res.status(401).json({ error: 'Нет токена' });
    }
    const token = header.split(' ')[1];
    if (!token) {
        return res.status(401).json({ error: 'Нет токена' });
    }
    try {
        const data = jwt.verify(token, process.env.JWT_SECRET);
        req.user = data;
        next();
    } catch (err) {
        return res.status(401).json({ error: 'Токен недействителен' });
    }
}

function staffMiddleware(req, res, next) {
    if (!req.user || !req.user.is_staff) {
        return res.status(403).json({ error: 'Нет прав' });
    }
    next();
}

module.exports = { authMiddleware, staffMiddleware };
