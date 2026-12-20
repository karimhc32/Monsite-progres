// Saisie des notes par groupe, moyenne en direct
let eleves = [];
const corps = document.getElementById('listeNotes');

// Même calcul que le serveur : moyenne pondérée des notes des types déclarés
function moyenne(n) {
  const m = moduleCourant;
  const parts = [];
  if (m.has_td) parts.push([n.td, m.coef_td]);
  if (m.has_tp) parts.push([n.tp, m.coef_tp]);
  parts.push([n.exam, m.coef_exam]);
  const utiles = parts.filter(([, c]) => c > 0);
  if (!utiles.length || utiles.some(([v]) => v === null || v === '' || v === undefined)) return null;
  return utiles.reduce((s, [v, c]) => s + Number(v) * c, 0) / utiles.reduce((s, [, c]) => s + c, 0);
}

async function charger() {
  eleves = moduleCourant ? await api(`/api/grades?module=${moduleCourant.id}`) : [];
  const m = moduleCourant;
  document.querySelectorAll('.col-td').forEach(c => { c.hidden = !(m && m.has_td); });
  document.querySelectorAll('.col-tp').forEach(c => { c.hidden = !(m && m.has_tp); });
  infoCoefs.textContent = m ? 'Coefficients : ' + [m.has_td && `TD ${m.coef_td}`, m.has_tp && `TP ${m.coef_tp}`, `Examen ${m.coef_exam}`].filter(Boolean).join(', ') : '';
  remplirOptions(filtreGroupe, [...new Set(eleves.map(e => e.groupe).filter(Boolean))].sort());
  afficher();
}

function afficher() {
  corps.replaceChildren();
  const liste = eleves.filter(e => !filtreGroupe.value || e.groupe === filtreGroupe.value);
  videNotes.hidden = liste.length > 0;
  liste.forEach(e => {
    const ligne = cloner('tplNote');
    remplir(ligne, e);
    const cible = ligne.querySelector('[data-champ="moyenne"]');
    const maj = () => { const v = moyenne(e); cible.textContent = v === null ? '—' : v.toFixed(2); };
    ligne.querySelectorAll('[data-note]').forEach(champ => {
      champ.value = note(e[champ.dataset.note]);
      champ.addEventListener('input', () => {
        const v = champ.value === '' ? null : Number(champ.value);
        champ.classList.toggle('invalide', v !== null && (v < 0 || v > 20));
        e[champ.dataset.note] = v;
        maj();
      });
    });
    maj();
    corps.append(ligne);
  });
  document.querySelectorAll('.col-td').forEach(c => { c.hidden = !(moduleCourant && moduleCourant.has_td); });
  document.querySelectorAll('.col-tp').forEach(c => { c.hidden = !(moduleCourant && moduleCourant.has_tp); });
}

filtreGroupe.addEventListener('change', afficher);
btnEnregistrerNotes.addEventListener('click', async () => {
  if (!moduleCourant) return toast("Choisissez d'abord un module.", 'erreur');
  const horsLimites = eleves.some(e => ['td', 'tp', 'exam'].some(k => e[k] !== null && e[k] !== undefined && (e[k] < 0 || e[k] > 20)));
  if (horsLimites) return toast('Une note hors de l\'intervalle 0-20 est refusée. Corrigez les cases en rouge.', 'erreur');
  try {
    await api('/api/grades', { method: 'PUT', body: { module_id: moduleCourant.id,
      notes: eleves.map(e => ({ student_id: e.student_id, td: e.td, tp: e.tp, exam: e.exam })) } });
    toast('Notes enregistrées.', 'succes');
  } catch (err) { toast(err.message, 'erreur'); }
});

demarrer(charger);
