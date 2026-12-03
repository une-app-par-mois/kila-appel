/**
 * @jest-environment node
 */
// Icône de l'appli (ticket 082, charte §2) : PNG référencés par app.json, lus sans dépendance.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { inflateSync } from 'node:zlib';
import app from '../../app.json';
import jetons from '../../design/jetons.json';

const root = join(__dirname, '..', '..');
const { encre, marge, papier } = jetons.couleurs;

type Png = { width: number; height: number; channels: number; pixels: Uint8Array };

const byte = (bytes: Uint8Array, index: number) => bytes[index] ?? 0;

/** Retire les filtres PNG (0 à 4) ligne par ligne ; un autre filtre est une erreur. */
const unfilter = (raw: Uint8Array, width: number, height: number, channels: number) => {
  const stride = width * channels;
  const pixels = new Uint8Array(height * stride);
  for (let y = 0; y < height; y++) {
    const filter = byte(raw, y * (stride + 1));
    if (filter > 4) throw new Error(`Filtre PNG inconnu : ${filter} (ligne ${y})`);
    for (let x = 0; x < stride; x++) {
      const value = byte(raw, y * (stride + 1) + 1 + x);
      const a = x >= channels ? byte(pixels, y * stride + x - channels) : 0;
      const b = y > 0 ? byte(pixels, (y - 1) * stride + x) : 0;
      const c = x >= channels && y > 0 ? byte(pixels, (y - 1) * stride + x - channels) : 0;
      const p = a + b - c;
      const paeth =
        Math.abs(p - a) <= Math.abs(p - b) && Math.abs(p - a) <= Math.abs(p - c)
          ? a
          : Math.abs(p - b) <= Math.abs(p - c)
            ? b
            : c;
      const predictor = [0, a, b, (a + b) >> 1, paeth][filter] ?? 0;
      pixels[y * stride + x] = (value + predictor) & 0xff;
    }
  }
  return pixels;
};

/** Décode un PNG 8 bits RVB ou RVBA non entrelacé (seuls formats produits par le ticket 082). */
const readPng = (path: string): Png => {
  const bytes = readFileSync(join(root, path));
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const chunks: Uint8Array[] = [];
  let header: DataView | undefined;
  for (let at = 8; at < bytes.length; ) {
    const length = view.getUint32(at);
    const type = String.fromCharCode(...bytes.subarray(at + 4, at + 8));
    if (type === 'IHDR') header = new DataView(bytes.buffer, bytes.byteOffset + at + 8, length);
    if (type === 'IDAT') chunks.push(bytes.subarray(at + 8, at + 8 + length));
    at += 12 + length;
  }
  if (!header) throw new Error(`${path} : en-tête IHDR absent`);
  const width = header.getUint32(0);
  const height = header.getUint32(4);
  const [depth, colorType, interlace] = [8, 9, 12].map((i) => header?.getUint8(i));
  if (depth !== 8 || interlace !== 0 || (colorType !== 2 && colorType !== 6)) {
    throw new Error(`${path} : format non pris en charge (${depth} bits, type ${colorType})`);
  }
  const channels = colorType === 6 ? 4 : 3;
  const compressed = new Uint8Array(chunks.reduce((sum, chunk) => sum + chunk.length, 0));
  let offset = 0;
  for (const chunk of chunks) {
    compressed.set(chunk, offset);
    offset += chunk.length;
  }
  return {
    width,
    height,
    channels,
    pixels: unfilter(inflateSync(compressed), width, height, channels),
  };
};

const hex = (png: Png, x: number, y: number) => {
  const at = (y * png.width + x) * png.channels;
  const rgb = [0, 1, 2].map((i) =>
    byte(png.pixels, at + i)
      .toString(16)
      .padStart(2, '0'),
  );
  return `#${rgb.join('')}`.toUpperCase();
};
const alpha = (png: Png, x: number, y: number) =>
  png.channels === 4 ? byte(png.pixels, (y * png.width + x) * 4 + 3) : 255;

/** Points couverts (alpha non nul) hors du cercle centré de diamètre `ratio` × côté. */
const coveredOutsideCircle = (png: Png, ratio: number) => {
  const radius = (png.width * ratio) / 2;
  let count = 0;
  for (let y = 0; y < png.height; y++) {
    for (let x = 0; x < png.width; x++) {
      const distance = Math.hypot(x + 0.5 - png.width / 2, y + 0.5 - png.height / 2);
      if (distance > radius && alpha(png, x, y) > 0) count++;
    }
  }
  return count;
};

const expo = app.expo as typeof app.expo & {
  icon?: string;
  android: {
    adaptiveIcon?: { foregroundImage?: string; monochromeImage?: string; backgroundColor?: string };
  };
};
const adaptive = expo.android.adaptiveIcon ?? {};
// Zone sûre d'Android : cercle de 66 dp sur un calque de 108 dp (plus strict que 66 % du côté).
const SAFE_ZONE = 66 / 108;

// Empreinte de design/logo.svg : les PNG en sont tirés par scripts/icones.sh (transcription MVG).
const LOGO_SHA256 = '2018205d067daabd03e3bd98859e60313f3d4362de7e3dcb4df9570b7597a749';

describe('Icône de l’appli (ticket 082, charte §2)', () => {
  it('logo inchangé depuis la génération des icônes', () => {
    const hash = createHash('sha256')
      .update(readFileSync(join(root, 'design', 'logo.svg')))
      .digest('hex');
    if (hash !== LOGO_SHA256) {
      throw new Error(
        'design/logo.svg a changé : reporter le dessin dans scripts/icones.sh, relancer le script ' +
          '(PNG de assets/images/), puis mettre à jour LOGO_SHA256.',
      );
    }
  });

  it('décodeur : un filtre PNG inconnu est une erreur', () => {
    expect(() => unfilter(Uint8Array.from([5, 0, 0, 0]), 1, 1, 3)).toThrow(
      'Filtre PNG inconnu : 5',
    );
  });

  it('app.json déclare l’icône, l’icône adaptative et le fond Papier', () => {
    expect(expo.icon).toBe('./assets/images/icon.png');
    expect(adaptive).toEqual({
      foregroundImage: './assets/images/adaptive-icon.png',
      monochromeImage: './assets/images/adaptive-icon-monochrome.png',
      backgroundColor: papier,
    });
  });

  it('icône 1024 opaque, fond Papier, couleurs du symbole intactes', () => {
    const png = readPng(expo.icon ?? '');
    expect([png.width, png.height, png.channels]).toEqual([1024, 1024, 3]);
    expect(hex(png, 0, 0)).toBe(papier);
    expect(hex(png, 1023, 1023)).toBe(papier);
    // Marge rouge (x = 18) et coche (point 33,41) du logo, à 12,25 px par unité, décalé de 120 px.
    expect(hex(png, 340, 512)).toBe(marge);
    expect(hex(png, 524, 622)).toBe(encre);
  });

  it('icône 1024 : espace de protection d’au moins quatre largeurs de marge (12 unités)', () => {
    const png = readPng(expo.icon ?? '');
    // Seule la bande de 147 px (12 unités à 12,25 px) est parcourue, octet par octet.
    const band = Math.ceil(12 * 12.25);
    const paper = [1, 3, 5].map((i) => Number.parseInt(papier.slice(i, i + 2), 16));
    let marked = 0;
    for (let y = 0; y < 1024; y++) {
      const fullRow = y < band || y >= 1024 - band;
      for (let x = 0; x < 1024; x = fullRow || x !== band - 1 ? x + 1 : 1024 - band) {
        const at = (y * 1024 + x) * 3;
        if (paper.some((value, i) => png.pixels[at + i] !== value)) marked++;
      }
    }
    expect(marked).toBe(0);
  });

  it.each([
    ['avant-plan', adaptive.foregroundImage],
    ['monochrome', adaptive.monochromeImage],
  ])('icône adaptative %s : 1024 transparente, rien hors de la zone sûre', (_name, path) => {
    const png = readPng(path ?? '');
    expect([png.width, png.height, png.channels]).toEqual([1024, 1024, 4]);
    expect(alpha(png, 0, 0)).toBe(0);
    expect(coveredOutsideCircle(png, SAFE_ZONE)).toBe(0);
  });

  it('variante monochrome : une seule couleur, Encre', () => {
    const png = readPng(adaptive.monochromeImage ?? '');
    const colors = new Set<string>();
    for (let y = 0; y < png.height; y++) {
      for (let x = 0; x < png.width; x++) if (alpha(png, x, y) > 0) colors.add(hex(png, x, y));
    }
    expect([...colors]).toEqual([encre]);
  });
});
