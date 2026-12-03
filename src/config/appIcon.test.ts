/**
 * @jest-environment node
 */
// Icône de l'appli (ticket 082, charte §2) : PNG référencés par app.json, lus sans dépendance.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { inflateSync } from 'node:zlib';
import app from '../../app.json';
import jetons from '../../design/jetons.json';

const root = join(__dirname, '..', '..');
const { encre, marge, papier } = jetons.couleurs;

type Png = { width: number; height: number; channels: number; pixels: Uint8Array };

/** Décode un PNG 8 bits RVB ou RVBA non entrelacé (seuls formats produits par le ticket 082). */
const byte = (bytes: Uint8Array, index: number) => bytes[index] ?? 0;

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
  const raw = inflateSync(compressed);
  const stride = width * channels;
  const pixels = new Uint8Array(height * stride);
  for (let y = 0; y < height; y++) {
    const filter = byte(raw, y * (stride + 1));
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
  return { width, height, channels, pixels };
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

describe('Icône de l’appli (ticket 082, charte §2)', () => {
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
    const protection = 12 * 12.25;
    let marked = 0;
    for (let y = 0; y < 1024; y++) {
      for (let x = 0; x < 1024; x++) {
        const inBand = Math.min(x, y, 1023 - x, 1023 - y) < protection;
        if (inBand && hex(png, x, y) !== papier) marked++;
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
