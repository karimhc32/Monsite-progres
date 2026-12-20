// Modification du profil de l'enseignant
demarrer(async () => {
  const moi = await api('/api/auth/me');
  nom.value = moi.nom; prenom.value = moi.prenom; grade.value = moi.grade; email.value = moi.email;
});
formProfil.addEventListener('submit', async e => {
  e.preventDefault();
  try {
    await api('/api/auth/me', { method: 'PUT', body: { nom: nom.value, prenom: prenom.value,
      grade: grade.value, email: email.value, password: password.value } });
    password.value = '';
    document.getElementById('nomEnseignant').textContent = `${prenom.value} ${nom.value}`;
    document.getElementById('gradeEnseignant').textContent = grade.value;
    toast('Profil enregistré.', 'succes');
  } catch (err) { toast(err.message, 'erreur'); }
});
