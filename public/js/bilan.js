// Bilan de fin de module et téléchargement Excel
const corps = document.getElementById('listeBilan');
const classes = { Admis: 'ok', 'Ajourné': 'danger', Incomplet: 'alerte' };

async function charger() {
  corps.replaceChildren();
  lienExcel.hidden = !moduleCourant;
  if (!moduleCourant) { videBilan.hidden = false; return; }
  lienExcel.href = `/api/bilan/export?module=${moduleCourant.id}`;
  const { etudiants } = await api(`/api/bilan?module=${moduleCourant.id}`);
  videBilan.hidden = etudiants.length > 0;
  document.querySelectorAll('.col-td').forEach(c => { c.hidden = !moduleCourant.has_td; });
  document.querySelectorAll('.col-tp').forEach(c => { c.hidden = !moduleCourant.has_tp; });
  etudiants.forEach(e => {
    const ligne = cloner('tplBilan');
    remplir(ligne, { ...e, td: note(e.td), tp: note(e.tp), exam: note(e.exam),
      moyenne: e.moyenne === null ? '—' : e.moyenne.toFixed(2) });
    const badge = ligne.querySelector('[data-champ="decision"]');
    badge.classList.add(classes[e.decision]);
    corps.append(ligne);
  });
}
demarrer(charger);
