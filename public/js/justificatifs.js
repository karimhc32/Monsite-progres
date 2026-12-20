// Justificatifs d'absence
let absences = [];
let absenceChoisie = null;
const corps = document.getElementById('listeAbsences');

async function charger() {
  absenceChoisie = null; blocJustif.hidden = true;
  absences = moduleCourant ? await api(`/api/justifs?module=${moduleCourant.id}`) : [];
  afficher();
}

function afficher() {
  corps.replaceChildren();
  const liste = absences.filter(a => !filtreStatut.value || (filtreStatut.value === 'j') === !!a.justif_file);
  videAbsences.hidden = liste.length > 0;
  liste.forEach(a => {
    const ligne = cloner('tplAbsence');
    const justifiee = !!a.justif_file;
    remplir(ligne, { ...a, groupe: a.groupe || 'Tous', statut: justifiee ? 'Justifiée' : 'Non justifiée' });
    ligne.querySelector('[data-champ="statut"]').classList.add(justifiee ? 'ok' : 'danger');
    const lien = ligne.querySelector('[data-champ="lienFichier"]');
    lien.hidden = !justifiee; if (justifiee) lien.href = `/api/justifs/fichier/${a.justif_file}`;
    ligne.querySelector('[data-action="justifier"]').hidden = justifiee;
    ligne.querySelector('[data-action="retirer"]').hidden = !justifiee;
    ligne.querySelector('[data-action="justifier"]').addEventListener('click', () => {
      absenceChoisie = a; formJustif.reset();
      titreJustif.textContent = `Justifier l'absence de ${a.prenom} ${a.nom} (${a.date})`;
      blocJustif.hidden = false; blocJustif.scrollIntoView({ behavior: 'smooth' });
    });
    ligne.querySelector('[data-action="retirer"]').addEventListener('click', async () => {
      if (!confirm('Retirer ce justificatif ? L\'absence redeviendra non justifiée.')) return;
      try { await api(`/api/justifs/${a.id}`, { method: 'DELETE' }); await charger(); toast('Justificatif retiré.'); }
      catch (e) { toast(e.message, 'erreur'); }
    });
    corps.append(ligne);
  });
}

filtreStatut.addEventListener('change', afficher);
btnAnnulerJustif.addEventListener('click', () => { blocJustif.hidden = true; });
formJustif.addEventListener('submit', async e => {
  e.preventDefault();
  const donnees = new FormData();
  donnees.append('fichier', fichierJustif.files[0]); donnees.append('motif', motif.value);
  try {
    await api(`/api/justifs/${absenceChoisie.id}`, { method: 'POST', body: donnees });
    await charger(); toast('Absence justifiée.', 'succes');
  } catch (err) { toast(err.message, 'erreur'); }
});

demarrer(charger);
