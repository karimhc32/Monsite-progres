// ===== Fonctions communes à toutes les pages =====
let moduleCourant = null;
let listeModules = [];

// Appel de l'API : JSON ou FormData, erreurs lisibles
async function api(url, options = {}) {
  const opts = { credentials: 'same-origin', ...options };
  if (opts.body && !(opts.body instanceof FormData)) {
    opts.headers = { 'Content-Type': 'application/json', ...opts.headers };
    opts.body = JSON.stringify(opts.body);
  }
  let rep;
  try { rep = await fetch(url, opts); }
  catch { throw new Error('Connexion impossible. Vérifiez votre réseau.'); }
  const surConnexion = location.pathname.endsWith('index.html') || location.pathname === '/';
  if (rep.status === 401 && !surConnexion) { location.href = 'index.html'; throw new Error('Session expirée.'); }
  const data = (rep.headers.get('content-type') || '').includes('json') ? await rep.json() : null;
  if (!rep.ok) throw new Error((data && data.error) || 'Erreur du serveur.');
  return data;
}

// Message temporaire en bas de l'écran
let minuteur;
function toast(message, type = '') {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = message;
  el.className = type;
  el.hidden = false;
  clearTimeout(minuteur);
  minuteur = setTimeout(() => { el.hidden = true; }, 4000);
}

// Clone un <template> de la page
const cloner = id => document.getElementById(id).content.firstElementChild.cloneNode(true);

// Remplit les éléments [data-champ] avec les valeurs d'un objet
function remplir(el, donnees) {
  el.querySelectorAll('[data-champ]').forEach(c => {
    const v = donnees[c.dataset.champ];
    if (v !== undefined) c.textContent = v === null ? '' : v;
  });
}

const note = v => (v === null || v === undefined || v === '') ? '' : (Math.round(Number(v) * 100) / 100).toString();

// Remplit une liste déroulante (le 1er choix « tous » du HTML est conservé)
function remplirOptions(select, valeurs) {
  [...select.options].slice(1).forEach(o => o.remove());
  valeurs.forEach(v => select.append(new Option(v, v)));
}

// Charge les modules de l'enseignant et remplit le sélecteur de module
async function chargerModules() {
  listeModules = await api('/api/modules');
  const select = document.getElementById('moduleSelect');
  const memorise = localStorage.getItem('moduleId');
  moduleCourant = listeModules.find(m => String(m.id) === memorise) || listeModules[0] || null;
  if (moduleCourant) localStorage.setItem('moduleId', moduleCourant.id);
  else localStorage.removeItem('moduleId');
  if (select) {
    [...select.options].slice(1).forEach(o => o.remove());
    listeModules.forEach(m => select.append(new Option(`${m.code} — ${m.intitule}`, m.id)));
    select.value = moduleCourant ? moduleCourant.id : '';
  }
}

// Point d'entrée des pages connectées : fn(module) est rappelée à chaque changement de module
async function demarrer(fn) {
  try {
    const moi = await api('/api/auth/me');
    document.getElementById('nomEnseignant').textContent = `${moi.prenom} ${moi.nom}`;
    document.getElementById('gradeEnseignant').textContent = moi.grade;
    document.getElementById('btnDeconnexion').addEventListener('click', async () => {
      await api('/api/auth/logout', { method: 'POST' });
      location.href = 'index.html';
    });
    const select = document.getElementById('moduleSelect');
    if (select) {
      await chargerModules();
      select.addEventListener('change', () => {
        localStorage.setItem('moduleId', select.value);
        moduleCourant = listeModules.find(m => String(m.id) === select.value) || null;
        fn(moduleCourant).catch(e => toast(e.message, 'erreur'));
      });
    }
    await fn(moduleCourant);
  } catch (e) { toast(e.message, 'erreur'); }
}

// Application installable : enregistrement du service worker
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

// Bouton Menu : tiroir sur téléphone, barre latérale repliable sur ordinateur
(function initialiserMenu() {
  const bouton = document.getElementById('btnMenu'), lateral = document.getElementById('lateral');
  if (!bouton || !lateral) return;
  const mobile = () => matchMedia('(max-width: 860px)').matches;
  bouton.addEventListener('click', e => {
    e.stopPropagation();
    if (mobile()) lateral.classList.toggle('ouvert');
    else document.querySelector('.app').classList.toggle('replie');
  });
  document.addEventListener('click', e => { if (!lateral.contains(e.target)) lateral.classList.remove('ouvert'); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') lateral.classList.remove('ouvert'); });
})();
