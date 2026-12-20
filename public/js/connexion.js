// Page de connexion et d'inscription
const ongC = document.getElementById('ongletConnexion'), ongI = document.getElementById('ongletInscription');
const formC = document.getElementById('formConnexion'), formI = document.getElementById('formInscription');

function afficher(inscription) {
  formC.hidden = inscription; formI.hidden = !inscription;
  ongC.setAttribute('aria-selected', !inscription); ongI.setAttribute('aria-selected', inscription);
}
ongC.addEventListener('click', () => afficher(false));
ongI.addEventListener('click', () => afficher(true));

formC.addEventListener('submit', async e => {
  e.preventDefault();
  try {
    await api('/api/auth/login', { method: 'POST',
      body: { email: cEmail.value, password: cPassword.value } });
    location.href = 'modules.html';
  } catch (err) { toast(err.message, 'erreur'); }
});

formI.addEventListener('submit', async e => {
  e.preventDefault();
  try {
    await api('/api/auth/register', { method: 'POST', body: { nom: iNom.value, prenom: iPrenom.value,
      grade: iGrade.value, email: iEmail.value, password: iPassword.value } });
    location.href = 'modules.html';
  } catch (err) { toast(err.message, 'erreur'); }
});

// Déjà connecté : on va directement à l'application
api('/api/auth/me').then(() => { location.href = 'modules.html'; }).catch(() => {});
