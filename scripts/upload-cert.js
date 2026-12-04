#!/usr/bin/env node
// SEC-15 (ticket 099) : le certificat de la clé d'envoi est épinglé dans le dépôt.
// Usage : node scripts/upload-cert.js <empreinte SHA-256 lue par keytool> (build.sh), ou
// node scripts/upload-cert.js --check-file (fichier seul) ; échoue (code 1) si
// `config/upload-cert-sha256.txt` est à remplir, mal formé, ou désigne une autre clé.
// Une empreinte de certificat est publique : elle n'est pas un secret (SEC-13).
const { readFileSync } = require('node:fs');
const { join } = require('node:path');

const PINNED_FILE = join(__dirname, '..', 'config', 'upload-cert-sha256.txt');
// Marqueur du fichier tant que le porteur n'a pas donné l'empreinte de la Play Console.
const PLACEHOLDER = 'A_REMPLIR';
// Format de `keytool -list -v` : 32 octets en hexadécimal majuscule, séparés par « : ».
const SHA256 = /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/;

/** Empreinte épinglée, en majuscules ; lève une erreur au moindre écart. */
const parsePinned = (text) => {
  const lines = text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '' && !line.startsWith('#'));
  if (lines.includes(PLACEHOLDER)) {
    throw new Error(`SEC-15 : empreinte de la clé d’envoi à remplir (${PLACEHOLDER}).`);
  }
  if (lines.length !== 1) {
    throw new Error('SEC-15 : une seule empreinte attendue dans config/upload-cert-sha256.txt.');
  }
  const pinned = lines[0].toUpperCase();
  if (!SHA256.test(pinned)) {
    throw new Error('SEC-15 : empreinte épinglée hors du format SHA-256 de keytool.');
  }
  return pinned;
};

/** Lève une erreur si l'empreinte lue n'est pas celle épinglée. */
const checkUploadCert = (actual, pinned) => {
  if (typeof actual !== 'string' || actual.toUpperCase() !== pinned) {
    throw new Error('SEC-15 : clé d’envoi différente de l’empreinte épinglée.');
  }
};

/** `--check-file` : valide le seul fichier épinglé (tâche checks, sans secret, C1). */
const main = (args) => {
  try {
    const pinned = parsePinned(readFileSync(PINNED_FILE, 'utf8'));
    if (args.length === 1 && args[0] === '--check-file') return 0;
    if (args.length !== 1) throw new Error('Usage : node scripts/upload-cert.js <empreinte>');
    checkUploadCert(args[0], pinned);
    return 0;
  } catch (error) {
    console.error(error.message);
    return 1;
  }
};

if (require.main === module) {
  process.exitCode = main(process.argv.slice(2));
}

module.exports = { checkUploadCert, parsePinned, PLACEHOLDER };
