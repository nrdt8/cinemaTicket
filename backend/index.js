const express = require('express');
const cors = require('cors');
const path = require('path');

const authRoutes = require('./routes/authRoutes');
const moviesRoutes = require('./routes/moviesRoutes');

const app = express();

app.use(cors());
app.use(express.json());
app.use('/uploads/posters', express.static(path.join(__dirname, 'uploads', 'posters')));

app.use('/api/auth', authRoutes);
app.use('/api/movies', moviesRoutes);

app.listen(3000, () => {
    console.log('Server running on http://localhost:3000');
});