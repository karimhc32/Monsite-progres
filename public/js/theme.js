// Mode clair / sombre : mémorisé sur l'appareil, suit le réglage du système par défaut
(function () {
  const cle = 'theme';
  const lire = () => { try { return localStorage.getItem(cle); } catch { return null; } };
  const systeme = () => matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  const courant = () => lire() || systeme();
  function appliquer(t) {
    document.documentElement.setAttribute('data-theme', t);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = t === 'dark' ? '#0b1020' : '#1b2540';
    document.querySelectorAll('[data-theme-toggle]').forEach(b => {
      b.textContent = t === 'dark' ? 'Mode clair' : 'Mode sombre';
      b.setAttribute('aria-pressed', t === 'dark');
    });
  }
  appliquer(courant());   // appliqué dès le chargement : pas de flash
  document.addEventListener('DOMContentLoaded', () => {
    appliquer(courant());
    document.querySelectorAll('[data-theme-toggle]').forEach(b => b.addEventListener('click', () => {
      const nouveau = courant() === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem(cle, nouveau); } catch {}
      appliquer(nouveau);
    }));
  });
})();
