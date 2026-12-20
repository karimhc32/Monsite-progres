const router = require('express').Router();
const XLSX = require('xlsx');
const multer = require('multer');
const db = require('../db');
const { moduleDe } = require('../auth');
const enMemoire = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

const etudiantDe = (req, id) => db.prepare(
  'SELECT s.* FROM students s JOIN modules m ON m.id=s.module_id WHERE s.id=? AND m.teacher_id=?').get(id, req.teacherId);

router.get('/', (req, res) => {
  if (!moduleDe(req, req.query.module)) return res.status(404).json({ error: 'Module introuvable.' });
  res.json(db.prepare('SELECT * FROM students WHERE module_id=? ORDER BY groupe, nom, prenom').all(req.query.module));
});

router.post('/', (req, res) => {
  const { module_id, matricule, nom, prenom, groupe = '', email = '' } = req.body;
  if (!moduleDe(req, module_id)) return res.status(404).json({ error: 'Module introuvable.' });
  if (!matricule || !nom || !prenom) return res.status(400).json({ error: 'Matricule, nom et prénom sont obligatoires.' });
  try {
    db.prepare('INSERT INTO students (module_id,matricule,nom,prenom,groupe,email) VALUES (?,?,?,?,?,?)')
      .run(module_id, String(matricule).trim(), nom.trim(), prenom.trim(), String(groupe).trim(), email.trim());
    res.json({ ok: true });
  } catch { res.status(409).json({ error: 'Ce matricule existe déjà dans ce module.' }); }
});

router.put('/:id', (req, res) => {
  if (!etudiantDe(req, req.params.id)) return res.status(404).json({ error: 'Étudiant introuvable.' });
  const { matricule, nom, prenom, groupe = '', email = '' } = req.body;
  if (!matricule || !nom || !prenom) return res.status(400).json({ error: 'Matricule, nom et prénom sont obligatoires.' });
  try {
    db.prepare('UPDATE students SET matricule=?,nom=?,prenom=?,groupe=?,email=? WHERE id=?')
      .run(String(matricule).trim(), nom.trim(), prenom.trim(), String(groupe).trim(), email.trim(), req.params.id);
    res.json({ ok: true });
  } catch { res.status(409).json({ error: 'Ce matricule existe déjà dans ce module.' }); }
});

router.delete('/:id', (req, res) => {
  if (!etudiantDe(req, req.params.id)) return res.status(404).json({ error: 'Étudiant introuvable.' });
  db.prepare('DELETE FROM students WHERE id=?').run(req.params.id);
  res.json({ ok: true });
});

// Import Excel / CSV : colonnes matricule, nom, prénom, groupe, email (en-tête sur la 1re ligne)
router.post('/import', enMemoire.single('fichier'), (req, res) => {
  const moduleId = req.body.module_id;
  if (!moduleDe(req, moduleId)) return res.status(404).json({ error: 'Module introuvable.' });
  if (!req.file) return res.status(400).json({ error: 'Aucun fichier reçu.' });
  let lignes;
  try {
    let wb;
    if (/\.csv$/i.test(req.file.originalname)) {
      // CSV : lecture en UTF-8 (accents) ; le point-virgule (Excel français) est reconnu
      const texte = req.file.buffer.toString('utf8').replace(/^\uFEFF/, '');
      const sep = texte.split('\n')[0].includes(';') ? ';' : ',';
      wb = XLSX.read(texte, { type: 'string', FS: sep });
    } else wb = XLSX.read(req.file.buffer, { type: 'buffer' });
    lignes = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' });
  } catch { return res.status(400).json({ error: 'Fichier illisible.' }); }
  const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]/g, '');
  const prendre = (l, noms) => { const k = Object.keys(l).find(c => noms.includes(norm(c))); return k ? String(l[k]).trim() : ''; };
  const ajout = db.prepare(`INSERT INTO students (module_id,matricule,nom,prenom,groupe,email) VALUES (?,?,?,?,?,?)
    ON CONFLICT(module_id,matricule) DO UPDATE SET nom=excluded.nom, prenom=excluded.prenom, groupe=excluded.groupe, email=excluded.email`);
  let importes = 0, ignores = 0;
  db.transaction(() => {
    for (const l of lignes) {
      const mat = prendre(l, ['matricule', 'mat']), nom = prendre(l, ['nom']), pre = prendre(l, ['prenom']);
      if (!mat || !nom || !pre) { ignores++; continue; }
      ajout.run(moduleId, mat, nom, pre, prendre(l, ['groupe', 'grp']), prendre(l, ['email', 'mail']));
      importes++;
    }
  })();
  res.json({ importes, ignores });
});
module.exports = router;
