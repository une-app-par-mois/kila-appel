// Garde-fou de la promotion coupée (ticket 111q, ABS-05 ; réponse du porteur à Q1 du 2026-12-05) :
// la base de la copie de secours n'est effacée que si ses octets sont exactement le début de la
// source, ou la source entière (copie coupée, partielle ou complète). Lecture par blocs, sans
// charger les bases entières en mémoire ; ni chemin ni contenu ne sortent d'ici (ABS-04).

/** Lecteur séquentiel d'un fichier : taille connue à l'ouverture, refermé par l'appelant. */
export type ByteReader = {
  readonly size: number;
  /** Au plus `length` octets à la position courante, qui avance d'autant. */
  read(length: number): Promise<Uint8Array>;
  close(): void;
};

/** Taille d'un bloc comparé. */
export const BLOCK = 64 * 1024;

/** Vrai si les blocs lus sont identiques, octet par octet. */
const sameBytes = (a: Uint8Array, b: Uint8Array) => {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) return false;
  return true;
};

/**
 * Vrai si `copy` a une taille inférieure ou égale à celle de `source` et que ses octets sont ceux
 * du début de `source`, comparés par blocs sur toute sa longueur. Une lecture plus courte que
 * prévu donne faux ; une erreur de lecture remonte. Les deux fichiers sont toujours refermés.
 */
export const startsWith = async (
  open: (path: string) => ByteReader,
  copy: string,
  source: string,
  block = BLOCK,
): Promise<boolean> => {
  const first = open(copy);
  try {
    const second = open(source);
    try {
      if (first.size > second.size) return false;
      let left = first.size;
      while (left > 0) {
        const length = Math.min(block, left);
        const [a, b] = [await first.read(length), await second.read(length)];
        if (a.length !== length || !sameBytes(a, b)) return false;
        left -= length;
      }
      return true;
    } finally {
      second.close();
    }
  } finally {
    first.close();
  }
};
