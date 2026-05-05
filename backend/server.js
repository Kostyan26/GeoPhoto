require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

const authRoutes = require('./routes/auth');
const postsRoutes = require('./routes/posts');
const markersRoutes = require('./routes/markers');
const commentsRoutes = require('./routes/comments');
const likesRoutes = require('./routes/likes');
const tagsRoutes = require('./routes/tags');
const categoriesRoutes = require('./routes/categories');
const adminRoutes = require('./routes/admin');
const profileRoutes = require('./routes/profile');

app.use('/api/auth', authRoutes);
app.use('/api/posts', postsRoutes);
app.use('/api/markers', markersRoutes);
app.use('/api', commentsRoutes);
app.use('/api/posts', likesRoutes);
app.use('/api/tags', tagsRoutes);
app.use('/api/categories', categoriesRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/profile', profileRoutes);

const PORT = process.env.PORT || 3001;
app.listen(PORT, function() {
    console.log('Сервер запущен на порту ' + PORT);
});
