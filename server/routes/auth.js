const router = require('express').Router();
const bcrypt = require('bcryptjs');
const db = require('../db');
const { signer, exiger } = require('../auth');

const champs = 'id, nom, prenom, grade, email';

router.post('/register', (req, res) => {
  const { nom, prenom, grade, email, password } = req.body;
  if (![nom, prenom, grade, email, password].every(v => v && String(v).trim()))
    return res.status(400).json({ error: 'Tous les champs sont obligatoires.' });
  if (password.length < 6) return res.status(400).json({ error: 'Mot de passe : 6 caractères minimum.' });
  if (db.prepare('SELECT 1 FROM teachers WHERE email=?').get(email))
    return res.status(409).json({ error: 'Cet email est déjà utilisé.' });
  const r = db.prepare('INSERT INTO teachers (nom,prenom,grade,email,password) VALUES (?,?,?,?,?)')
    .run(nom.trim(), prenom.trim(), grade.trim(), email.trim().toLowerCase(), bcrypt.hashSync(password, 10));
  signer(res, r.lastInsertRowid);
  res.json({ ok: true });
});

router.post('/login', (req, res) => {
  const { email, password } = req.body;
  const t = db.prepare('SELECT * FROM teachers WHERE email=?').get(String(email || '').toLowerCase());
  if (!t || !bcrypt.compareSync(password || '', t.password))
    return res.status(401).json({ error: 'Email ou mot de passe incorrect.' });
  signer(res, t.id);
  res.json({ ok: true });
});

router.post('/logout', (req, res) => { res.clearCookie('token'); res.json({ ok: true }); });

router.get('/me', exiger, (req, res) =>
  res.json(db.prepare(`SELECT ${champs} FROM teachers WHERE id=?`).get(req.teacherId)));

router.put('/me', exiger, (req, res) => {
  const { nom, prenom, grade, email, password } = req.body;
  if (![nom, prenom, grade, email].every(v => v && String(v).trim()))
    return res.status(400).json({ error: 'Nom, prénom, grade et email sont obligatoires.' });
  const autre = db.prepare('SELECT id FROM teachers WHERE email=? AND id<>?').get(email, req.teacherId);
  if (autre) return res.status(409).json({ error: 'Cet email est déjà utilisé.' });
  db.prepare('UPDATE teachers SET nom=?,prenom=?,grade=?,email=? WHERE id=?')
    .run(nom.trim(), prenom.trim(), grade.trim(), email.trim().toLowerCase(), req.teacherId);
  if (password) {
    if (password.length < 6) return res.status(400).json({ error: 'Mot de passe : 6 caractères minimum.' });
    db.prepare('UPDATE teachers SET password=? WHERE id=?').run(bcrypt.hashSync(password, 10), req.teacherId);
  }
  res.json({ ok: true });
});
module.exports = router;
