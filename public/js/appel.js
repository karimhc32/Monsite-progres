// Appel : séances, fiche imprimable, lecture de la photo, correction et enregistrement
let seanceOuverte = null;      // séance en cours d'appel
let fichierPhoto = null;       // photo choisie, à envoyer à l'enregistrement
const corpsSeances = document.getElementById('listeSeances');

async function charger() {
  fermerAppel();
  corpsSeances.replaceChildren();
  type.replaceChildren();
  if (!moduleCourant) { videSeances.hidden = false; return; }
  [['Cours', moduleCourant.has_cours], ['TD', moduleCourant.has_td], ['TP', moduleCourant.has_tp]]
    .filter(([, actif]) => actif).forEach(([t]) => type.append(new Option(t, t)));
  const etudiants = await api(`/api/students?module=${moduleCourant.id}`);
  remplirOptions(groupeSeance, [...new Set(etudiants.map(e => e.groupe).filter(Boolean))].sort());
  const seances = await api(`/api/sessions?module=${moduleCourant.id}`);
  videSeances.hidden = seances.length > 0;
  seances.forEach(s => {
    const ligne = cloner('tplSeance');
    remplir(ligne, { ...s, groupe: s.groupe || 'Tous' });
    ligne.querySelector('[data-champ="lienFiche"]').href = `fiche.html?seance=${s.id}`;
    ligne.querySelector('[data-action="ouvrir"]').addEventListener('click', () => ouvrir(s.id));
    ligne.querySelector('[data-action="supprimer"]').addEventListener('click', async () => {
      if (!confirm('Supprimer cette séance et son appel ?')) return;
      try { await api(`/api/sessions/${s.id}`, { method: 'DELETE' }); await charger(); toast('Séance supprimée.'); }
      catch (e) { toast(e.message, 'erreur'); }
    });
    corpsSeances.append(ligne);
  });
}

formSeance.addEventListener('submit', async e => {
  e.preventDefault();
  if (!moduleCourant) return toast("Choisissez d'abord un module.", 'erreur');
  try {
    const r = await api('/api/sessions', { method: 'POST', body: { module_id: moduleCourant.id,
      date: date.value, type: type.value, groupe: groupeSeance.value, intitule: intituleSeance.value } });
    await charger(); await ouvrir(r.id);
    toast('Séance créée.', 'succes');
  } catch (err) { toast(err.message, 'erreur'); }
});

// Fiche vierge : mêmes paramètres que la séance, sans l'enregistrer
btnFicheVierge.addEventListener('click', () => {
  if (!moduleCourant) return toast("Choisissez d'abord un module.", 'erreur');
  const p = new URLSearchParams({ date: date.value, type: type.value,
    groupe: groupeSeance.value, intitule: intituleSeance.value });
  location.href = `fiche.html?${p}`;
});

async function ouvrir(id) {
  seanceOuverte = await api(`/api/sessions/${id}`);
  fichierPhoto = null; photoFiche.value = ''; btnLire.disabled = true;
  resultatLecture.textContent = ''; progression.hidden = true;
  titreAppel.textContent = `Appel du ${seanceOuverte.date}`;
  infoAppel.textContent = `${seanceOuverte.type}, groupe : ${seanceOuverte.groupe || 'tous'}${seanceOuverte.intitule ? ', ' + seanceOuverte.intitule : ''}`;
  if (seanceOuverte.photo && !seanceOuverte.photo.endsWith('.pdf')) {
    apercuPhoto.src = `/api/justifs/fichier/${seanceOuverte.photo}`; apercuPhoto.hidden = false;
  } else apercuPhoto.hidden = true;
  listeAppel.replaceChildren();
  seanceOuverte.lignes.forEach(l => {
    const ligne = cloner('tplLigneAppel');
    remplir(ligne, { identite: `${l.nom} ${l.prenom}`, matricule: l.matricule });
    ligne.dataset.etudiant = l.student_id;
    ligne.querySelectorAll('input').forEach(r => {
      r.name = `presence-${l.student_id}`;
      r.checked = Number(r.value) === l.present;
    });
    listeAppel.append(ligne);
  });
  blocAppel.hidden = false;
  blocAppel.scrollIntoView({ behavior: 'smooth' });
}

function fermerAppel() { seanceOuverte = null; blocAppel.hidden = true; }
btnFermer.addEventListener('click', fermerAppel);

btnTousPresents.addEventListener('click', () =>
  listeAppel.querySelectorAll('input[value="1"]').forEach(r => { r.checked = true; }));

photoFiche.addEventListener('change', () => {
  fichierPhoto = photoFiche.files[0] || null;
  btnLire.disabled = !fichierPhoto;
  if (fichierPhoto) { apercuPhoto.src = URL.createObjectURL(fichierPhoto); apercuPhoto.hidden = false; }
});

// Lecture de la photo (OCR dans le navigateur avec Tesseract.js, chargé à la demande)
function chargerTesseract() {
  if (window.Tesseract) return Promise.resolve();
  return new Promise((ok, ko) => {
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
    s.onload = ok; s.onerror = () => ko(new Error('Lecture automatique indisponible hors connexion.'));
    document.head.append(s);
  });
}
const normaliser = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');

// Prépare la photo pour l'écriture manuscrite : orientation, taille, niveaux de gris,
// puis noir et blanc LOCAL (compare chaque point à son voisinage : supprime les ombres et les lignes claires)
async function preparerImage(fichier) {
  let bitmap;
  try { bitmap = await createImageBitmap(fichier, { imageOrientation: 'from-image' }); }
  catch { bitmap = await createImageBitmap(fichier); }
  const echelle = Math.min(2.5, 2200 / bitmap.width);
  const toile = document.createElement('canvas');
  toile.width = Math.round(bitmap.width * echelle); toile.height = Math.round(bitmap.height * echelle);
  const ctx = toile.getContext('2d');
  ctx.drawImage(bitmap, 0, 0, toile.width, toile.height);
  const L = toile.width, H = toile.height;
  const img = ctx.getImageData(0, 0, L, H), px = img.data;
  const gris = new Uint8Array(L * H);
  for (let i = 0; i < gris.length; i++)
    gris[i] = Math.round(0.299 * px[i * 4] + 0.587 * px[i * 4 + 1] + 0.114 * px[i * 4 + 2]);
  // Image intégrale : moyenne du voisinage de chaque point en temps constant
  const S = new Float64Array((L + 1) * (H + 1));
  for (let y = 0; y < H; y++) {
    let ligne = 0;
    for (let x = 0; x < L; x++) { ligne += gris[y * L + x]; S[(y + 1) * (L + 1) + x + 1] = S[y * (L + 1) + x + 1] + ligne; }
  }
  const r = Math.max(15, Math.round(L / 45));
  for (let y = 0; y < H; y++) {
    const y0 = Math.max(0, y - r), y1 = Math.min(H, y + r + 1);
    for (let x = 0; x < L; x++) {
      const x0 = Math.max(0, x - r), x1 = Math.min(L, x + r + 1);
      const moyenne = (S[y1 * (L + 1) + x1] - S[y0 * (L + 1) + x1] - S[y1 * (L + 1) + x0] + S[y0 * (L + 1) + x0]) / ((x1 - x0) * (y1 - y0));
      const v = gris[y * L + x] < moyenne * 0.8 ? 0 : 255;
      const i = (y * L + x) * 4;
      px[i] = px[i + 1] = px[i + 2] = v; px[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return toile;
}

// Distance de Levenshtein : tolère les lettres mal lues
function distance(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
const erreursPermises = n => n <= 3 ? 0 : n <= 6 ? 1 : 2;
// Ressemble-t-il à un des mots lus ? (le mot peut aussi avoir été coupé en deux par la lecture)
function motTrouve(mot, mots) {
  if (!mot) return false;
  const max = erreursPermises(mot.length);
  return mots.some(m => Math.abs(m.length - mot.length) <= max && distance(m, mot) <= max);
}
// Corrige les confusions de chiffres fréquentes à la main (O/0, l/1, S/5, B/8)
const enChiffres = t => t.replace(/[oO]/g, '0').replace(/[lIi|]/g, '1').replace(/[sS]/g, '5').replace(/[bB]/g, '8').replace(/\D/g, '');

btnLire.addEventListener('click', async () => {
  if (!fichierPhoto || !seanceOuverte) return;
  btnLire.disabled = true; progression.hidden = false; progression.value = 0;
  resultatLecture.textContent = 'Lecture de la fiche en cours…';
  try {
    await chargerTesseract();
    const toile = await preparerImage(fichierPhoto);
    const lecteur = await Tesseract.createWorker('fra+eng', 1, {
      logger: m => { if (m.status === 'recognizing text') progression.value = Math.round(m.progress * 100); } });
    // Deux lectures : « texte épars » (la mieux adaptée aux cases remplies à la main) puis « bloc »
    let brut = '';
    for (const mode of ['11', '6']) {
      await lecteur.setParameters({ tessedit_pageseg_mode: mode, preserve_interword_spaces: '1' });
      brut += '\n' + (await lecteur.recognize(toile)).data.text;
    }
    await lecteur.terminate();
    texteLu.textContent = brut.trim();

    const mots = brut.split(/[\s,;:.|_\-]+/).map(normaliser).filter(m => m.length >= 2);
    const chiffres = enChiffres(brut);
    let reconnus = 0;
    seanceOuverte.lignes.forEach(l => {
      const mat = String(l.matricule).replace(/\D/g, '');
      const parMatricule = mat.length >= 4 && (chiffres.includes(mat) || motTrouve(mat, mots.map(enChiffres).filter(Boolean)));
      const parNom = motTrouve(normaliser(l.nom), mots) && motTrouve(normaliser(l.prenom), mots);
      const trouve = parMatricule || parNom;
      const ligne = listeAppel.querySelector(`[data-etudiant="${l.student_id}"]`);
      ligne.querySelector(`input[value="${trouve ? 1 : 0}"]`).checked = true;
      if (trouve) reconnus++;
    });
    resultatLecture.textContent = `${reconnus} présent(s) reconnu(s) sur ${seanceOuverte.lignes.length}. Vérifiez et corrigez si besoin avant d'enregistrer.`;
  } catch (err) { resultatLecture.textContent = ''; toast(err.message, 'erreur'); }
  progression.hidden = true; btnLire.disabled = false;
});

btnEnregistrer.addEventListener('click', async () => {
  if (!seanceOuverte) return;
  const presents = [...listeAppel.querySelectorAll('.ligne-appel')]
    .filter(l => l.querySelector('input[value="1"]').checked).map(l => Number(l.dataset.etudiant));
  try {
    await api(`/api/sessions/${seanceOuverte.id}/attendance`, { method: 'PUT', body: { presents } });
    if (fichierPhoto) {
      const donnees = new FormData(); donnees.append('photo', fichierPhoto);
      await api(`/api/sessions/${seanceOuverte.id}/photo`, { method: 'POST', body: donnees });
    }
    toast('Appel enregistré.', 'succes');
    await charger();
  } catch (err) { toast(err.message, 'erreur'); }
});

demarrer(charger);
