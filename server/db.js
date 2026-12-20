// Base de données SQLite : création des tables
const Database = require('better-sqlite3');
const path = require('path');
const db = new Database(path.join(__dirname, '..', 'data', 'app.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS teachers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nom TEXT NOT NULL, prenom TEXT NOT NULL, grade TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE, password TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS modules (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  teacher_id INTEGER NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
  code TEXT NOT NULL, intitule TEXT NOT NULL, niveau TEXT NOT NULL, annee TEXT NOT NULL,
  has_cours INTEGER DEFAULT 0, has_td INTEGER DEFAULT 0, has_tp INTEGER DEFAULT 0,
  coef_td REAL DEFAULT 0, coef_tp REAL DEFAULT 0, coef_exam REAL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS students (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  module_id INTEGER NOT NULL REFERENCES modules(id) ON DELETE CASCADE,
  matricule TEXT NOT NULL, nom TEXT NOT NULL, prenom TEXT NOT NULL,
  groupe TEXT DEFAULT '', email TEXT DEFAULT '',
  UNIQUE(module_id, matricule)
);
CREATE TABLE IF NOT EXISTS sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  module_id INTEGER NOT NULL REFERENCES modules(id) ON DELETE CASCADE,
  date TEXT NOT NULL, type TEXT NOT NULL, groupe TEXT DEFAULT '', intitule TEXT DEFAULT '',
  photo TEXT
);
CREATE TABLE IF NOT EXISTS attendance (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id INTEGER NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  present INTEGER NOT NULL DEFAULT 0,
  motif TEXT, justif_file TEXT,
  UNIQUE(session_id, student_id)
);
CREATE TABLE IF NOT EXISTS grades (
  student_id INTEGER PRIMARY KEY REFERENCES students(id) ON DELETE CASCADE,
  td REAL, tp REAL, exam REAL
);
`);
module.exports = db;
