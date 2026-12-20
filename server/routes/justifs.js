const router = require('express').Router();
const path = require('path');
const db = require('../db');
const upload = require('../upload');
const { moduleDe } = require('../auth');

const ligneDe = (req, id) => db.prepare(`SELECT a.* FROM attendance a
  JOIN sessions se ON se.id=a.session_id JOIN modules m ON m.id=se.module_id
  WHERE a.id=? AND m.teacher_id=?`).get(id, req.teacherId);

// Liste des absences d'un module (justifiées ou non)
router.get('/', (req, res) => {
  if (!moduleDe(req, req.query.module)) return res.status(404).json({ error: 'Module introuvable.' });
  res.json(db.prepare(`SELECT a.id, a.motif, a.justif_file, se.date, se.type, se.groupe,
    s.matricule, s.nom, s.prenom
    FROM attendance a JOIN sessions se ON se.id=a.session_id JOIN students s ON s.id=a.student_id
    WHERE se.module_id=? AND a.present=0 ORDER BY se.date DESC, s.nom`).all(req.query.module));
});

// Joindre un justificatif (photo ou PDF) + motif : l'absence devient justifiée
router.post('/:id', upload.single('fichier'), (req, res) => {
  const l = ligneDe(req, req.params.id);
  if (!l) return res.status(404).json({ error: 'Absence introuvable.' });
  if (l.present) return res.status(400).json({ error: "Cet étudiant était présent : pas d'absence à justifier." });
  if (!req.file || !String(req.body.motif || '').trim())
    return res.status(400).json({ error: 'Un fichier (image ou PDF) et un motif sont obligatoires.' });
  db.prepare('UPDATE attendance SET justif_file=?, motif=? WHERE id=?')
    .run(req.file.filename, req.body.motif.trim(), l.id);
  res.json({ ok: true });
});

router.delete('/:id', (req, res) => {
  if (!ligneDe(req, req.params.id)) return res.status(404).json({ error: 'Absence introuvable.' });
  db.prepare('UPDATE attendance SET justif_file=NULL, motif=NULL WHERE id=?').run(req.params.id);
  res.json({ ok: true });
});

// Téléchargement protégé : le fichier doit appartenir à une séance ou une absence de l'enseignant
router.get('/fichier/:nom', (req, res) => {
  const nom = path.basename(req.params.nom);
  const ok = db.prepare(`SELECT 1 FROM modules m
    LEFT JOIN sessions se ON se.module_id=m.id
    LEFT JOIN attendance a ON a.session_id=se.id
    WHERE m.teacher_id=? AND (se.photo=? OR a.justif_file=?) LIMIT 1`).get(req.teacherId, nom, nom);
  if (!ok) return res.status(404).json({ error: 'Fichier introuvable.' });
  res.sendFile(path.join(upload.dossier, nom));
});
module.exports = router;
