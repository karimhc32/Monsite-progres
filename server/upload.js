// Envoi de fichiers : images et PDF uniquement, 8 Mo max
const multer = require('multer');
const path = require('path');
const crypto = require('crypto');
const dossier = path.join(__dirname, '..', 'data', 'uploads');
const OK = ['.jpg', '.jpeg', '.png', '.webp', '.pdf'];
module.exports = multer({
  storage: multer.diskStorage({
    destination: dossier,
    filename: (req, file, cb) =>
      cb(null, crypto.randomBytes(12).toString('hex') + path.extname(file.originalname).toLowerCase())
  }),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (req, file, cb) =>
    cb(null, OK.includes(path.extname(file.originalname).toLowerCase()))
});
module.exports.dossier = dossier;
