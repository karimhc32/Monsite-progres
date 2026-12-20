// Gestion des modules
const corps = document.getElementById('listeModules');

function afficherModules() {
  corps.replaceChildren();
  document.getElementById('videModules').hidden = listeModules.length > 0;
  listeModules.forEach(m => {
    const ligne = cloner('tplModule');
    const types = [m.has_cours && 'Cours', m.has_td && 'TD', m.has_tp && 'TP'].filter(Boolean).join(', ');
    const coefs = [m.has_td && `TD ×${m.coef_td}`, m.has_tp && `TP ×${m.coef_tp}`, `Examen ×${m.coef_exam}`].filter(Boolean).join(', ');
    remplir(ligne, { ...m, types, coefs });
    if (moduleCourant && m.id === moduleCourant.id) ligne.querySelector('[data-action="choisir"]').hidden = true;
    ligne.querySelector('[data-action="choisir"]').addEventListener('click', () => {
      document.getElementById('moduleSelect').value = m.id;
      document.getElementById('moduleSelect').dispatchEvent(new Event('change'));
      afficherModules();
    });
    ligne.querySelector('[data-action="modifier"]').addEventListener('click', () => modifier(m));
    ligne.querySelector('[data-action="supprimer"]').addEventListener('click', async () => {
      if (!confirm(`Supprimer le module ${m.code} avec ses étudiants, séances et notes ?`)) return;
      try { await api(`/api/modules/${m.id}`, { method: 'DELETE' }); await chargerModules(); afficherModules(); toast('Module supprimé.'); }
      catch (e) { toast(e.message, 'erreur'); }
    });
    corps.append(ligne);
  });
}

function modifier(m) {
  moduleId.value = m.id; code.value = m.code; intitule.value = m.intitule; niveau.value = m.niveau; annee.value = m.annee;
  has_cours.checked = !!m.has_cours; has_td.checked = !!m.has_td; has_tp.checked = !!m.has_tp;
  coef_td.value = m.coef_td; coef_tp.value = m.coef_tp; coef_exam.value = m.coef_exam;
  titreFormModule.textContent = `Modifier le module ${m.code}`;
  btnAnnuler.hidden = false;
  scrollTo({ top: 0, behavior: 'smooth' });
}
function reinitialiser() {
  formModule.reset(); moduleId.value = ''; coef_exam.value = 1;
  titreFormModule.textContent = 'Nouveau module'; btnAnnuler.hidden = true;
}
btnAnnuler.addEventListener('click', reinitialiser);

formModule.addEventListener('submit', async e => {
  e.preventDefault();
  const corpsReq = { code: code.value, intitule: intitule.value, niveau: niveau.value, annee: annee.value,
    has_cours: has_cours.checked, has_td: has_td.checked, has_tp: has_tp.checked,
    coef_td: coef_td.value, coef_tp: coef_tp.value, coef_exam: coef_exam.value };
  try {
    if (moduleId.value) await api(`/api/modules/${moduleId.value}`, { method: 'PUT', body: corpsReq });
    else await api('/api/modules', { method: 'POST', body: corpsReq });
    await chargerModules(); afficherModules(); reinitialiser();
    toast('Module enregistré.', 'succes');
  } catch (err) { toast(err.message, 'erreur'); }
});

demarrer(async () => afficherModules());
