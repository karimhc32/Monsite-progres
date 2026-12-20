// Fiche de présence imprimable : en-tête + lignes vides à remplir à la main
const params = new URLSearchParams(location.search);

demarrer(async () => {
  const moi = await api('/api/auth/me');
  let infos = { date: params.get('date') || '', type: params.get('type') || '',
    groupe: params.get('groupe') || '', intitule: params.get('intitule') || '' };
  let mod = moduleCourant;
  if (params.get('seance')) {
    const s = await api(`/api/sessions/${params.get('seance')}`);
    infos = s; mod = listeModules.find(m => m.id === s.module_id) || mod;
  }
  if (!mod) return toast("Choisissez d'abord un module.", 'erreur');
  const etudiants = await api(`/api/students?module=${mod.id}`);
  const effectif = etudiants.filter(e => !infos.groupe || e.groupe === infos.groupe).length;

  fModule.textContent = `${mod.code} — ${mod.intitule} (${mod.niveau}, ${mod.annee})`;
  fEnseignant.textContent = `${moi.grade} ${moi.prenom} ${moi.nom}`;
  fDate.textContent = infos.date; fType.textContent = infos.type;
  fGroupe.textContent = infos.groupe || 'Tous'; fIntitule.textContent = infos.intitule;
  listeFiche.replaceChildren();
  for (let i = 1; i <= Math.max(effectif + 5, 20); i++) {
    const ligne = cloner('tplLigneFiche');
    remplir(ligne, { numero: i });
    listeFiche.append(ligne);
  }
});
btnImprimer.addEventListener('click', () => window.print());
