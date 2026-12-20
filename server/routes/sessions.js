const router = require('express').Router();
const db = require('../db');
const upload = require('../upload');
const { moduleDe } = require('../auth');

const seanceDe = (req, id) => db.prepare(
  'SELECT se.* FROM sessions se JOIN modules m ON m.id=se.module_id WHERE se.id=? AND m.teacher_id=?').get(id, req.teacherId);

router.get('/', (req, res) => {
  if (!moduleDe(req, req.query.module)) return res.status(404).json({ error: 'Module introuvable.' });
  res.json(db.prepare(`SELECT se.*,
    (SELECT COUNT(*) FROM attendance a WHERE a.session_id=se.id AND a.present=1) AS presents,
    (SELECT COUNT(*) FROM attendance a WHERE a.session_id=se.id AND a.present=0) AS absents
    FROM sessions se WHERE module_id=? ORDER BY date DESC, id DESC`).all(req.query.module));
});

// Créer une séance : tous les étudiants du groupe sont initialement absents
router.post('/', (req, res) => {
  const { module_id, date, type, groupe = '', intitule = '' } = req.body;
  const mod = moduleDe(req, module_id);
  if (!mod) return res.status(404).json({ error: 'Module introuvable.' });
  const types = { Cours: mod.has_cours, TD: mod.has_td, TP: mod.has_tp };
  if (!date || !types[type]) return res.status(400).json({ error: 'Date et type (déclaré dans le module) obligatoires.' });
  const id = db.transaction(() => {
    const r = db.prepare('INSERT INTO sessions (module_id,date,type,groupe,intitule) VALUES (?,?,?,?,?)')
      .run(module_id, date, type, groupe, intitule);
    const liste = groupe
      ? db.prepare('SELECT id FROM students WHERE module_id=? AND groupe=?').all(module_id, groupe)
      : db.prepare('SELECT id FROM students WHERE module_id=?').all(module_id);
    const ins = db.prepare('INSERT INTO attendance (session_id,student_id,present) VALUES (?,?,0)');
    liste.forEach(s => ins.run(r.lastInsertRowid, s.id));
    return r.lastInsertRowid;
  })();
  res.json({ id });
});

router.get('/:id', (req, res) => {
  const se = seanceDe(req, req.params.id);
  if (!se) return res.status(404).json({ error: 'Séance introuvable.' });
  const lignes = db.prepare(`SELECT a.id AS attendance_id, a.present, a.motif, a.justif_file,
    s.id AS student_id, s.matricule, s.nom, s.prenom, s.groupe
    FROM attendance a JOIN students s ON s.id=a.student_id
    WHERE a.session_id=? ORDER BY s.nom, s.prenom`).all(se.id);
  res.json({ ...se, lignes });
});

// Enregistrer l'appel (après correction éventuelle) : { presents: [student_id, ...] }
router.put('/:id/attendance', (req, res) => {
  const se = seanceDe(req, req.params.id);
  if (!se) return res.status(404).json({ error: 'Séance introuvable.' });
  const presents = new Set((req.body.presents || []).map(Number));
  const maj = db.prepare('UPDATE attendance SET present=? WHERE session_id=? AND student_id=?');
  db.transaction(() => {
    db.prepare('SELECT student_id FROM attendance WHERE session_id=?').all(se.id)
      .forEach(l => maj.run(presents.has(l.student_id) ? 1 : 0, se.id, l.student_id));
  })();
  res.json({ ok: true });
});

// Photo de la fiche remplie, conservée avec la séance
router.post('/:id/photo', upload.single('photo'), (req, res) => {
  const se = seanceDe(req, req.params.id);
  if (!se) return res.status(404).json({ error: 'Séance introuvable.' });
  if (!req.file) return res.status(400).json({ error: 'Image ou PDF requis (8 Mo max).' });
  db.prepare('UPDATE sessions SET photo=? WHERE id=?').run(req.file.filename, se.id);
  res.json({ photo: req.file.filename });
});

router.delete('/:id', (req, res) => {
  if (!seanceDe(req, req.params.id)) return res.status(404).json({ error: 'Séance introuvable.' });
  db.prepare('DELETE FROM sessions WHERE id=?').run(req.params.id);
  res.json({ ok: true });
});
module.exports = router;
