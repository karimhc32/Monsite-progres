const router = require('express').Router();
const db = require('../db');
const { moduleDe } = require('../auth');
const { calculerMoyenne } = require('../bilan');

router.get('/', (req, res) => {
  if (!moduleDe(req, req.query.module)) return res.status(404).json({ error: 'Module introuvable.' });
  res.json(db.prepare(`SELECT s.id AS student_id, s.matricule, s.nom, s.prenom, s.groupe, g.td, g.tp, g.exam
    FROM students s LEFT JOIN grades g ON g.student_id=s.id
    WHERE s.module_id=? ORDER BY s.groupe, s.nom, s.prenom`).all(req.query.module));
});

// Enregistrer les notes : { module_id, notes: [{student_id, td, tp, exam}] } — refuse hors 0-20
router.put('/', (req, res) => {
  const mod = moduleDe(req, req.body.module_id);
  if (!mod) return res.status(404).json({ error: 'Module introuvable.' });
  const nettoyer = v => (v === '' || v === null || v === undefined) ? null : Number(v);
  const notes = (req.body.notes || []).map(n => ({
    student_id: n.student_id, td: nettoyer(n.td), tp: nettoyer(n.tp), exam: nettoyer(n.exam) }));
  for (const n of notes)
    for (const k of ['td', 'tp', 'exam'])
      if (n[k] !== null && (Number.isNaN(n[k]) || n[k] < 0 || n[k] > 20))
        return res.status(400).json({ error: 'Chaque note doit être comprise entre 0 et 20.' });
  const verif = db.prepare('SELECT 1 FROM students WHERE id=? AND module_id=?');
  const maj = db.prepare(`INSERT INTO grades (student_id,td,tp,exam) VALUES (?,?,?,?)
    ON CONFLICT(student_id) DO UPDATE SET td=excluded.td, tp=excluded.tp, exam=excluded.exam`);
  db.transaction(() => notes.forEach(n => { if (verif.get(n.student_id, mod.id)) maj.run(n.student_id, n.td, n.tp, n.exam); }))();
  res.json({ ok: true });
});
module.exports = router;
