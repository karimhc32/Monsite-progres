// Liste des étudiants du module de travail
let etudiants = [];
const corps = document.getElementById('listeEtudiants');

async function charger() {
  if (!moduleCourant) { etudiants = []; afficher(); return; }
  etudiants = await api(`/api/students?module=${moduleCourant.id}`);
  remplirOptions(filtreGroupe, [...new Set(etudiants.map(e => e.groupe).filter(Boolean))].sort());
  afficher();
}

function afficher() {
  const q = recherche.value.trim().toLowerCase();
  const liste = etudiants.filter(e => (!filtreGroupe.value || e.groupe === filtreGroupe.value) &&
    (!q || `${e.nom} ${e.prenom} ${e.matricule}`.toLowerCase().includes(q)));
  corps.replaceChildren();
  document.getElementById('videEtudiants').hidden = liste.length > 0;
  document.getElementById('compteur').textContent = moduleCourant
    ? `${liste.length} étudiant(s) affiché(s) sur ${etudiants.length}` : 'Créez ou choisissez un module pour commencer.';
  liste.forEach(e => {
    const ligne = cloner('tplEtudiant');
    remplir(ligne, e);
    ligne.querySelector('[data-action="modifier"]').addEventListener('click', () => {
      etudiantId.value = e.id; matricule.value = e.matricule; nom.value = e.nom; prenom.value = e.prenom;
      groupe.value = e.groupe; email.value = e.email;
      titreFormEtudiant.textContent = 'Modifier un étudiant'; btnAnnuler.hidden = false;
      scrollTo({ top: 0, behavior: 'smooth' });
    });
    ligne.querySelector('[data-action="supprimer"]').addEventListener('click', async () => {
      if (!confirm(`Supprimer ${e.prenom} ${e.nom} ?`)) return;
      try { await api(`/api/students/${e.id}`, { method: 'DELETE' }); await charger(); toast('Étudiant supprimé.'); }
      catch (err) { toast(err.message, 'erreur'); }
    });
    corps.append(ligne);
  });
}

function reinitialiser() {
  formEtudiant.reset(); etudiantId.value = '';
  titreFormEtudiant.textContent = 'Ajouter un étudiant'; btnAnnuler.hidden = true;
}
btnAnnuler.addEventListener('click', reinitialiser);
recherche.addEventListener('input', afficher);
filtreGroupe.addEventListener('change', afficher);

formEtudiant.addEventListener('submit', async e => {
  e.preventDefault();
  if (!moduleCourant) return toast("Choisissez d'abord un module.", 'erreur');
  const corpsReq = { module_id: moduleCourant.id, matricule: matricule.value, nom: nom.value,
    prenom: prenom.value, groupe: groupe.value, email: email.value };
  try {
    if (etudiantId.value) await api(`/api/students/${etudiantId.value}`, { method: 'PUT', body: corpsReq });
    else await api('/api/students', { method: 'POST', body: corpsReq });
    reinitialiser(); await charger(); toast('Étudiant enregistré.', 'succes');
  } catch (err) { toast(err.message, 'erreur'); }
});

formImport.addEventListener('submit', async e => {
  e.preventDefault();
  if (!moduleCourant) return toast("Choisissez d'abord un module.", 'erreur');
  const donnees = new FormData();
  donnees.append('module_id', moduleCourant.id);
  donnees.append('fichier', fichierImport.files[0]);
  try {
    const r = await api('/api/students/import', { method: 'POST', body: donnees });
    formImport.reset(); await charger();
    toast(`${r.importes} étudiant(s) importé(s)${r.ignores ? `, ${r.ignores} ligne(s) ignorée(s) (champs manquants)` : ''}.`, 'succes');
  } catch (err) { toast(err.message, 'erreur'); }
});

demarrer(charger);
