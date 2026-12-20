// Middleware d'authentification : jeton JWT dans un cookie httpOnly
const jwt = require('jsonwebtoken');
const db = require('./db');
const SECRET = process.env.JWT_SECRET || 'changez-ce-secret-en-production';

function signer(res, teacherId) {
  const token = jwt.sign({ id: teacherId }, SECRET, { expiresIn: '7d' });
  res.cookie('token', token, { httpOnly: true, sameSite: 'lax', maxAge: 7 * 864e5 });
}
function exiger(req, res, next) {
  try {
    const { id } = jwt.verify(req.cookies.token, SECRET);
    req.teacherId = id;
    next();
  } catch { res.status(401).json({ error: 'Non connecté' }); }
}
// Vérifie qu'un module appartient à l'enseignant connecté
function moduleDe(req, moduleId) {
  return db.prepare('SELECT * FROM modules WHERE id=? AND teacher_id=?').get(moduleId, req.teacherId);
}
module.exports = { signer, exiger, moduleDe };
