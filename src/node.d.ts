// Types minimaux de modules Node 22, pour les tests seulement (ADR-008, ticket 003).
// Déclaration locale plutôt que @types/node : décision du porteur du 2026-11-26.
declare module 'node:sqlite' {
  type Value = string | number | bigint | null | Uint8Array;

  interface StatementSync {
    run(...params: Value[]): { changes: number | bigint; lastInsertRowid: number | bigint };
    all(...params: Value[]): Record<string, Value>[];
  }

  export class DatabaseSync {
    constructor(path: string);
    prepare(sql: string): StatementSync;
    exec(sql: string): void;
    close(): void;
  }
}

// node:fs et node:path : tests des contrôles automatiques et des polices (ticket 003).
declare module 'node:fs' {
  interface Dirent {
    name: string;
    isDirectory(): boolean;
  }
  export function readdirSync(path: string, options: { withFileTypes: true }): Dirent[];
  export function readFileSync(path: string, encoding: 'utf8'): string;
  export function readFileSync(path: string): Uint8Array;
  // Dossier temporaire du test d'effacement dans le fichier (ticket 007d).
  export function mkdtempSync(prefix: string): string;
  export function rmSync(path: string, options: { recursive: true; force?: true }): void;
  // Fichiers piégés des tests de sauvegarde (ticket 014).
  export function writeFileSync(path: string, data: string | Uint8Array): void;
  export function copyFileSync(from: string, to: string): void;
  // Dossier dédié de la sauvegarde et imitation d'expo-file-system (ticket 014b).
  export function mkdirSync(path: string, options?: { recursive: boolean }): void;
  export function existsSync(path: string): boolean;
  export function readdirSync(path: string): string[];
  export function statSync(path: string): {
    size: number;
    isFile(): boolean;
    isDirectory(): boolean;
  };
  // Liens nommés comme les motifs du cache de l'ancienne version (ticket 111f).
  export function symlinkSync(target: string, path: string): void;
  export function openSync(path: string, flags: 'r'): number;
  export function readSync(
    fd: number,
    buffer: Uint8Array,
    offset: number,
    length: number,
    position: number,
  ): number;
  export function closeSync(fd: number): void;
}

// node:zlib : lecture des PNG de l'icône (ticket 082).
declare module 'node:zlib' {
  export function inflateSync(data: Uint8Array): Uint8Array;
}

declare module 'node:os' {
  export function tmpdir(): string;
}

// node:crypto : empreintes des polices (ticket 003).
declare module 'node:crypto' {
  interface Hash {
    update(data: Uint8Array): Hash;
    digest(encoding: 'hex'): string;
  }
  export function createHash(algorithm: 'sha256'): Hash;
}

declare module 'node:path' {
  export function join(...parts: string[]): string;
  export function relative(from: string, to: string): string;
  export function dirname(path: string): string;
  export function basename(path: string): string;
}

// node:child_process : générateur des fichiers fictifs de la campagne, lancé tel quel (ticket 042).
declare module 'node:child_process' {
  export function spawnSync(
    command: string,
    args: string[],
    // env : fuseau horaire d'un Jest enfant (ticket 109).
    options: { encoding: 'utf8'; env?: Record<string, string | undefined> },
  ): { status: number | null; stdout: string; stderr: string };
}

// Variable globale de Node (CommonJS), utilisée par les tests qui lisent le dépôt.
declare const __dirname: string;
