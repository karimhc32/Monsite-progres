# Progres — application web installable (PWA)

Application pour l'enseignant : présences, justificatifs d'absence, notes, bilan et export Excel.

## Lancer en local
```
npm install
npm start          # http://localhost:3000
```
Variable conseillée en ligne : `JWT_SECRET` (chaîne secrète longue).

## Organisation des fichiers (un langage = ses fichiers)
```
server/            Node.js + Express + SQLite
  server.js          point d'entrée, branche les routes
  db.js              tables SQLite
  auth.js            connexion (cookie JWT), contrôle des modules
  upload.js          envoi de fichiers (images/PDF, 8 Mo)
  bilan.js           calcul des moyennes et décisions
  routes/            auth, modules, students, sessions, justifs, grades, bilan (+ export Excel)
public/            interface (aucun HTML généré par JavaScript)
  *.html             structure : formulaires, tableaux, <template> des lignes
  css/style.css      thème moderne (variables de couleurs en tête de fichier)
  js/                un script par page + api.js commun
  sw.js, manifest.webmanifest, icons/   installation + page hors connexion
data/              base app.db et fichiers envoyés (créés automatiquement)
```
Pour modifier l'aspect : `public/css/style.css` (couleurs dans `:root`).
Pour modifier un tableau ou un formulaire : le fichier `.html` de la page (balises `<template>` pour les lignes).

## Mise en ligne (installation sur téléphone = HTTPS obligatoire)
Hébergeur Node.js avec disque persistant (Render, Railway, Fly.io, VPS) : commande de démarrage `npm start`,
dossier `data/` sur un volume persistant, HTTPS fourni par l'hébergeur. Ouvrir l'adresse sur le téléphone
puis « Ajouter à l'écran d'accueil » (ou « Installer » dans Chrome/Edge sur PC).

## Notes
- Fiche de présence : lignes vides ; les étudiants y écrivent matricule, nom, prénom. La lecture de la photo
  (Tesseract.js, chargé depuis Internet) coche les présents ; l'enseignant corrige avant d'enregistrer.
- Hors connexion : l'interface et la page « Hors connexion » sont en cache ; les données nécessitent le serveur.

© 2026 Progres — CHERBI Karim, SAAI Imad Eddine, RAHMANI Abderrahmane (Master 2 RT, Université Saad Dahlab Blida 1)
