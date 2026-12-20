const router = require('express').Router();
const ExcelJS = require('exceljs');
const db = require('../db');
const { moduleDe } = require('../auth');
const { bilan } = require('../bilan');

router.get('/', (req, res) => {
  const mod = moduleDe(req, req.query.module);
  if (!mod) return res.status(404).json({ error: 'Module introuvable.' });
  res.json({ module: mod, etudiants: bilan(mod) });
});

const entete = ws => {
  ws.getRow(ws.rowCount).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  ws.getRow(ws.rowCount).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F2A44' } };
};

// Fichier Excel final : Bilan, Présences (récapitulatif), Absences et justificatifs
router.get('/export', async (req, res) => {
  const mod = moduleDe(req, req.query.module);
  if (!mod) return res.status(404).json({ error: 'Module introuvable.' });
  const ens = db.prepare('SELECT nom, prenom, grade FROM teachers WHERE id=?').get(req.teacherId);
  const titre = `Enseignant : ${ens.grade} ${ens.prenom} ${ens.nom} — Module : ${mod.code} ${mod.intitule} (${mod.niveau}, ${mod.annee})`;
  const wb = new ExcelJS.Workbook();

  // 1. Bilan
  const w1 = wb.addWorksheet('Bilan');
  w1.addRow([titre]).font = { bold: true };
  w1.addRow([]);
  w1.addRow(['Matricule', 'Nom', 'Prénom', 'Groupe', 'Abs. justifiées', 'Abs. non justifiées',
    ...(mod.has_td ? ['TD'] : []), ...(mod.has_tp ? ['TP'] : []), 'Examen', 'Moyenne', 'Décision']);
  entete(w1);
  bilan(mod).forEach(e => w1.addRow([e.matricule, e.nom, e.prenom, e.groupe, e.abs_j, e.abs_nj,
    ...(mod.has_td ? [e.td] : []), ...(mod.has_tp ? [e.tp] : []), e.exam,
    e.moyenne === null ? '' : Math.round(e.moyenne * 100) / 100, e.decision]));

  // 2. Fiche de présence récapitulative : une colonne par séance (P / A / J)
  const seances = db.prepare('SELECT * FROM sessions WHERE module_id=? ORDER BY date, id').all(mod.id);
  const w2 = wb.addWorksheet('Présences');
  w2.addRow([titre]).font = { bold: true };
  w2.addRow([]);
  w2.addRow(['Matricule', 'Nom', 'Prénom', 'Groupe', ...seances.map(s => `${s.date} ${s.type}${s.groupe ? ' ' + s.groupe : ''}`)]);
  entete(w2);
  const att = db.prepare(`SELECT a.present, a.justif_file FROM attendance a WHERE a.session_id=? AND a.student_id=?`);
  db.prepare('SELECT * FROM students WHERE module_id=? ORDER BY groupe, nom, prenom').all(mod.id).forEach(st =>
    w2.addRow([st.matricule, st.nom, st.prenom, st.groupe, ...seances.map(se => {
      const a = att.get(se.id, st.id);
      return !a ? '' : a.present ? 'P' : a.justif_file ? 'J' : 'A';
    })]));
  w2.addRow([]);
  w2.addRow(['P = présent, A = absent non justifié, J = absent justifié']);

  // 3. Absences et justificatifs
  const w3 = wb.addWorksheet('Absences');
  w3.addRow([titre]).font = { bold: true };
  w3.addRow([]);
  w3.addRow(['Date', 'Type', 'Groupe', 'Matricule', 'Nom', 'Prénom', 'Statut', 'Motif', 'Justificatif']);
  entete(w3);
  db.prepare(`SELECT a.motif, a.justif_file, se.date, se.type, se.groupe, s.matricule, s.nom, s.prenom
    FROM attendance a JOIN sessions se ON se.id=a.session_id JOIN students s ON s.id=a.student_id
    WHERE se.module_id=? AND a.present=0 ORDER BY se.date, s.nom`).all(mod.id)
    .forEach(a => w3.addRow([a.date, a.type, a.groupe, a.matricule, a.nom, a.prenom,
      a.justif_file ? 'Justifiée' : 'Non justifiée', a.motif || '', a.justif_file || '']));

  [w1, w2, w3].forEach(w => w.columns.forEach(c => { c.width = 16; }));
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename="bilan-${mod.code}.xlsx"`);
  await wb.xlsx.write(res);
  res.end();
});
module.exports = router;
