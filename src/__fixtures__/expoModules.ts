// Imitations des modules natifs de fichiers et de base pour Jest (ticket 014b), sur node:fs et
// node:sqlite : on teste le code des adaptateurs (expoFiles.ts, expoDb.ts), pas les modules natifs
// (ADR-008). À utiliser dans une fabrique de jest.mock : `require(ce fichier).fakeFileSystem()`.
import { createHash } from 'node:crypto';
import {
  closeSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  openSync,
  readdirSync,
  readFileSync,
  readSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

type Part = string | { uri: string };
const uriOf = (parts: Part[]) =>
  parts
    .map((p) => (typeof p === 'string' ? p : p.uri))
    .reduce((a, b) => `${a.replace(/\/+$/, '')}/${b.replace(/^\/+/, '')}`);
const pathOf = (uri: string) => decodeURIComponent(uri.replace(/^file:\/\//, ''));
// Nom décodé, comme `Paths.basename` du module (ticket 111f).
const nameOf = (uri: string) => pathOf(uri).replace(/\/+$/, '').split('/').pop() ?? '';
// Comme le module natif, un lien est suivi : un lien vers un dossier est un dossier (111f).
const isDir = (path: string) => {
  try {
    return statSync(path).isDirectory();
  } catch {
    return false;
  }
};

class FakeFile {
  uri: string;
  constructor(...parts: Part[]) {
    this.uri = uriOf(parts);
  }
  get name() {
    return nameOf(this.uri);
  }
  get size() {
    return existsSync(pathOf(this.uri)) ? statSync(pathOf(this.uri)).size : 0;
  }
  // Ticket 111q : comme `FileHandle`, la position avance à chaque lecture ; taille connue.
  open() {
    const fd = openSync(pathOf(this.uri), 'r');
    let offset = 0;
    return {
      size: statSync(pathOf(this.uri)).size,
      readBytes: async (length: number) => {
        const buffer = new Uint8Array(length);
        const read = readSync(fd, buffer, 0, length, offset);
        offset += read;
        return buffer.slice(0, read);
      },
      close: () => closeSync(fd),
    };
  }
  // Ticket 033 : create échoue si le fichier existe ; write écrit du texte ou des octets.
  create() {
    if (existsSync(pathOf(this.uri))) throw new Error('FileAlreadyExists');
    writeFileSync(pathOf(this.uri), '');
  }
  async write(content: string | Uint8Array) {
    writeFileSync(pathOf(this.uri), content);
  }
  // `overwrite` (ticket 110b) : comme le module natif, la cible existante n'est remplacée qu'avec lui.
  async copy(destination: FakeFile, options?: { overwrite?: boolean }) {
    if (existsSync(pathOf(destination.uri)) && options?.overwrite !== true) {
      throw new Error('DestinationAlreadyExists');
    }
    copyFileSync(pathOf(this.uri), pathOf(destination.uri));
  }
  // Ticket 040a : déplacement (copie puis effacement : node.d.ts ne déclare que ces deux-là),
  // jamais par-dessus un fichier existant ; `uri` suit le fichier.
  async move(destination: FakeFile, options?: { overwrite?: boolean }) {
    if (existsSync(pathOf(destination.uri)) && options?.overwrite !== true) {
      throw new Error('DestinationAlreadyExists');
    }
    copyFileSync(pathOf(this.uri), pathOf(destination.uri));
    rmSync(pathOf(this.uri), { recursive: true });
    this.uri = destination.uri;
  }
  get exists() {
    return existsSync(pathOf(this.uri));
  }
  delete() {
    rmSync(pathOf(this.uri), { recursive: true });
  }
  // Ticket 110b : contenu entier, et empreinte en hexadécimal minuscule comme le module natif.
  async bytes() {
    return new Uint8Array(readFileSync(pathOf(this.uri)));
  }
  async digest(algorithm: string) {
    if (algorithm !== 'SHA-256') throw new Error('Algorithme non imité');
    return createHash('sha256')
      .update(readFileSync(pathOf(this.uri)))
      .digest('hex');
  }
}

class FakeDirectory {
  uri: string;
  constructor(...parts: Part[]) {
    this.uri = `${uriOf(parts).replace(/\/+$/, '')}/`;
  }
  get exists() {
    return existsSync(pathOf(this.uri));
  }
  create(options?: { intermediates?: boolean }) {
    mkdirSync(pathOf(this.uri), { recursive: options?.intermediates === true });
  }
  delete() {
    rmSync(pathOf(this.uri), { recursive: true, force: true });
  }
  get name() {
    return nameOf(this.uri);
  }
  // Ticket 111f : entrées directes, classées comme `listAsRecords` du module (lien suivi). Racine
  // absente ou illisible : liste vide, sans erreur, comme le module (`listFiles() ?: emptyList()`).
  list() {
    let names: string[];
    try {
      names = readdirSync(pathOf(this.uri));
    } catch {
      names = [];
    }
    return names.map((name) => {
      const uri = `${this.uri}${encodeURIComponent(name)}`;
      return isDir(pathOf(uri)) ? new FakeDirectory(uri) : new FakeFile(uri);
    });
  }
}

/**
 * Android : le cache de l'appareil est `<root>/cache dir/` (avec une espace : URI encodées).
 * iOS (ticket 014e) : conteneur `<root>/app data/`, cache `Library/Caches/`, dossier `tmp/`.
 * Place libre (ticket 110b) : `availableDiskSpace`, réglable par le test.
 */
export const fakeFileSystem = (layout: 'android' | 'ios' = 'android') => {
  const root = mkdtempSync(join(tmpdir(), 'kila-expo-fs-'));
  const cache = layout === 'ios' ? `${root}/app data/Library/Caches/` : `${root}/cache dir/`;
  return {
    File: FakeFile,
    Directory: FakeDirectory,
    FileMode: { ReadOnly: 'r' },
    Paths: {
      cache: new FakeDirectory(`file://${cache}`),
      root,
      availableDiskSpace: (1024 * 1024 * 1024) as number,
    },
  };
};

const fileUri = (path: string) => `file://${path.split('/').map(encodeURIComponent).join('/')}`;

/**
 * expo-document-picker (ticket 014e). Avec `copyToCacheDirectory`, copie le fichier que rend
 * `choose()` dans `<cacheRoot>/DocumentPicker/` (Android et iOS) ; sans, rend la copie que
 * dépose le sélecteur d'iOS (`asCopy`) dans `inboxRoot()`. `null` : annulé ; `choose` peut lever
 * une erreur (sélecteur en échec). Options relevées par `options` ; `size` : taille annoncée ;
 * `name` : nom du fichier choisi (ticket 033, `choisi.csv` pour l'import).
 */
export const fakeDocumentPicker = (
  cacheRoot: () => string,
  choose: () => string | null,
  options: (o: object) => void,
  inboxRoot: () => string = () => join(cacheRoot(), 'sans-inbox'),
  size: () => number | undefined = () => undefined,
  name: () => string = () => 'choisi.db',
) => {
  let next = 0;
  return {
    getDocumentAsync: async (o: { copyToCacheDirectory?: boolean }) => {
      options(o);
      const source = choose();
      if (source === null) return { canceled: true, assets: null };
      const dir = o.copyToCacheDirectory ? join(cacheRoot(), 'DocumentPicker') : inboxRoot();
      mkdirSync(dir, { recursive: true });
      next += 1;
      const path = join(dir, `${next}-${name()}`);
      copyFileSync(source, path);
      const asset = { name: name(), uri: fileUri(path), lastModified: 0, size: size() };
      return { canceled: false, assets: [asset] };
    },
  };
};

/**
 * expo-print (ticket 040a) : `render` imite la fonction de rendu en fichier. Elle relève ses options,
 * écrit `content` (un faux PDF, `%PDF-` en tête) dans `<printRoot()>/<n>-rapport.pdf`, comme le
 * module natif dans `cache/Print/`, et rend son URI. `uri` force l'URI rendue (chemins piégés) ;
 * `fail` : rendu en échec après la création d'un fichier partiel (Android crée le fichier avant
 * le rendu), message avec un nom fictif ; `noUri` : résolu sans `uri`, comme iOS peut le faire
 * (`ExpoPrintToFile.swift`, 58.0.9). La clé de la fonction du module n'est écrite
 * que dans la fabrique `jest.mock` d'un test (staticChecksPrint, 038).
 */
export const fakePrint = (printRoot: () => string) => {
  const state = {
    calls: [] as object[],
    content: '%PDF-1.7\n% rapport fictif\n' as string | Uint8Array,
    uri: null as string | null,
    fail: false,
    noUri: false,
  };
  let next = 0;
  const render = async (options: object) => {
    state.calls.push(options);
    if (state.noUri) return { numberOfPages: 0 };
    if (state.uri !== null) return { uri: state.uri, numberOfPages: 1 };
    mkdirSync(printRoot(), { recursive: true });
    next += 1;
    const path = join(printRoot(), `${next}-rapport.pdf`);
    writeFileSync(path, state.fail ? '%PDF-1.7\n% partiel' : state.content);
    if (state.fail) throw new Error(`${printRoot()}/Dupont-Lea.pdf`);
    return { uri: fileUri(path), numberOfPages: 1 };
  };
  return { state, render };
};

/** expo-sqlite : ouverture par nom et dossier (ou ':memory:'), options relevées par le mock. */
export const fakeSqlite = (open: (name: string, options?: object, directory?: string) => void) => ({
  openDatabaseAsync: async (name: string, options?: object, directory?: string) => {
    open(name, options, directory);
    const raw = new DatabaseSync(name === ':memory:' ? name : join(directory ?? '', name));
    return {
      runAsync: async (sql: string, params: (string | number | null)[]) => {
        const r = raw.prepare(sql).run(...params);
        return { changes: Number(r.changes), lastInsertRowId: Number(r.lastInsertRowid) };
      },
      getAllAsync: async (sql: string, params: (string | number | null)[]) =>
        raw.prepare(sql).all(...params),
      execAsync: async (sql: string) => raw.exec(sql),
      closeAsync: async () => raw.close(),
    };
  },
});

// expo-notifications : imitation dans un fichier voisin (111), réexportée pour les tests.
export { fakeNotifications } from '@/__fixtures__/expoNotificationsFake';
