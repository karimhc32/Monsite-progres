// Serveur Express : API + fichiers statiques (PWA)
const express = require('express');
const cookieParser = require('cookie-parser');
const path = require('path');
const { exiger } = require('./auth');

const app = express();
app.use(express.json());
app.use(cookieParser());

app.use('/api/auth', require('./routes/auth'));
app.use('/api/modules', exiger, require('./routes/modules'));
app.use('/api/students', exiger, require('./routes/students'));
app.use('/api/sessions', exiger, require('./routes/sessions'));
app.use('/api/justifs', exiger, require('./routes/justifs'));
app.use('/api/grades', exiger, require('./routes/grades'));
app.use('/api/bilan', exiger, require('./routes/bilan'));

app.use(express.static(path.join(__dirname, '..', 'public')));
app.use((err, req, res, next) => res.status(400).json({ error: err.message || 'Erreur' }));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Application disponible sur http://localhost:${PORT}`));
