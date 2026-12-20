const router = require('express').Router();
const db = require('../db');
const { moduleDe } = require('../auth');

const lire = b => ({
  code: String(b.code || '').trim(), intitule: String(b.intitule || '').trim(),
  niveau: String(b.niveau || '').trim(), annee: String(b.annee || '').trim(),
  has_cours: b.has_cours ? 1 : 0, has_td: b.has_td ? 1 : 0, has_tp: b.has_tp ? 1 : 0,
  coef_td: Number(b.coef_td) || 0, coef_tp: Number(b.coef_tp) || 0, coef_exam: Number(b.coef_exam) || 0
});
const valider = m => {
  if (!m.code || !m.intitule || !m.niveau || !m.annee) return 'Code, intitulé, niveau et année sont obligatoires.';
  if (!m.has_cours && !m.has_td && !m.has_tp) return 'Cochez au moins un type : Cours, TD ou TP.';
  if (m.coef_td < 0 || m.coef_tp < 0 || m.coef_exam < 0) return 'Les coefficients ne peuvent pas être négatifs.';
  if ((m.has_td ? m.coef_td : 0) + (m.has_tp ? m.coef_tp : 0) + m.coef_exam <= 0)
    return 'La somme des coefficients doit être supérieure à 0.';
  return null;
};

router.get('/', (req, res) =>
  res.json(db.prepare('SELECT * FROM modules WHERE teacher_id=? ORDER BY annee DESC, code').all(req.teacherId)));

router.post('/', (req, res) => {
  const m = lire(req.body), err = valider(m);
  if (err) return res.status(400).json({ error: err });
  const r = db.prepare(`INSERT INTO modules (teacher_id,code,intitule,niveau,annee,has_cours,has_td,has_tp,coef_td,coef_tp,coef_exam)
    VALUES (?,?,?,?,?,?,?,?,?,?,?)`).run(req.teacherId, m.code, m.intitule, m.niveau, m.annee,
    m.has_cours, m.has_td, m.has_tp, m.coef_td, m.coef_tp, m.coef_exam);
  res.json({ id: r.lastInsertRowid });
});

router.put('/:id', (req, res) => {
  if (!moduleDe(req, req.params.id)) return res.status(404).json({ error: 'Module introuvable.' });
  const m = lire(req.body), err = valider(m);
  if (err) return res.status(400).json({ error: err });
  db.prepare(`UPDATE modules SET code=?,intitule=?,niveau=?,annee=?,has_cours=?,has_td=?,has_tp=?,coef_td=?,coef_tp=?,coef_exam=? WHERE id=?`)
    .run(m.code, m.intitule, m.niveau, m.annee, m.has_cours, m.has_td, m.has_tp, m.coef_td, m.coef_tp, m.coef_exam, req.params.id);
  res.json({ ok: true });
});

router.delete('/:id', (req, res) => {
  if (!moduleDe(req, req.params.id)) return res.status(404).json({ error: 'Module introuvable.' });
  db.prepare('DELETE FROM modules WHERE id=?').run(req.params.id);
  res.json({ ok: true });
});
module.exports = router;
