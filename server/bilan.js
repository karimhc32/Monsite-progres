// Calcul du bilan : absences, moyenne pondérée, décision
const db = require('./db');

function calculerMoyenne(mod, g) {
  const parts = [];
  if (mod.has_td) parts.push([g.td, mod.coef_td]);
  if (mod.has_tp) parts.push([g.tp, mod.coef_tp]);
  parts.push([g.exam, mod.coef_exam]);
  const utiles = parts.filter(([, c]) => c > 0);
  if (!utiles.length || utiles.some(([n]) => n === null || n === undefined || n === '')) return null;
  const total = utiles.reduce((s, [, c]) => s + c, 0);
  return utiles.reduce((s, [n, c]) => s + n * c, 0) / total;
}

function bilan(mod) {
  const etudiants = db.prepare(`
    SELECT s.*, g.td, g.tp, g.exam,
      (SELECT COUNT(*) FROM attendance a JOIN sessions se ON se.id=a.session_id
        WHERE a.student_id=s.id AND a.present=0 AND a.justif_file IS NULL) AS abs_nj,
      (SELECT COUNT(*) FROM attendance a JOIN sessions se ON se.id=a.session_id
        WHERE a.student_id=s.id AND a.present=0 AND a.justif_file IS NOT NULL) AS abs_j
    FROM students s LEFT JOIN grades g ON g.student_id=s.id
    WHERE s.module_id=? ORDER BY s.groupe, s.nom, s.prenom`).all(mod.id);
  return etudiants.map(e => {
    const moyenne = calculerMoyenne(mod, e);
    return { ...e, moyenne,
      decision: moyenne === null ? 'Incomplet' : moyenne >= 10 ? 'Admis' : 'Ajourné' };
  });
}
module.exports = { bilan, calculerMoyenne };
