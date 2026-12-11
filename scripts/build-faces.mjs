#!/usr/bin/env node
/**
 * Compiles every face set in ./faces into a TypeScript module in ./src/lib/faces.
 *
 *   faces/<set>/set.json      palette, backgrounds, label
 *   faces/<set>/svgs/*.svg    one SVG per face
 *
 * Each SVG is reduced to a list of flat shapes. Any fill/stroke colour that
 * matches the set's palette is replaced by its palette slot number so the
 * avatar can be recoloured at runtime via the `colors` prop.
 *
 * A face's id comes from its file name with any leading number removed:
 *   "01_bengal_tiger.svg" -> "bengal-tiger"
 * The id (not the file order) decides which names map to which face, so you
 * can reorder, renumber or redraw files freely. Changing the id is what moves
 * users to a different face.
 *
 * Usage: node scripts/build-faces.mjs
 */
import { readFileSync, readdirSync, writeFileSync, statSync, mkdirSync } from 'node:fs';
import { join, basename, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const FACES_DIR = join(ROOT, 'faces');
const OUT_DIR = join(ROOT, 'src', 'lib', 'faces');

const SHAPE_TAGS = new Set(['polygon', 'polyline', 'path', 'rect', 'circle', 'ellipse', 'line']);
const GEOMETRY_ATTRS = new Set([
  'points', 'd', 'x', 'y', 'width', 'height', 'cx', 'cy', 'r', 'rx', 'ry',
  'x1', 'y1', 'x2', 'y2', 'transform',
]);
const STYLE_ATTRS = new Set([
  'fill-rule', 'clip-rule', 'opacity', 'fill-opacity', 'stroke-opacity', 'stroke-width',
  'stroke-linecap', 'stroke-linejoin', 'stroke-miterlimit',
]);
// Elements that carry no drawing and can be dropped silently.
const IGNORED_BLOCKS = ['title', 'desc', 'metadata'];

let warnings = 0;
const warn = (msg) => {
  warnings++;
  console.warn(`  ! ${msg}`);
};
class FaceError extends Error {}

function normaliseColour(value) {
  const v = value.trim();
  const short = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(v);
  if (short) return `#${short[1]}${short[1]}${short[2]}${short[2]}${short[3]}${short[3]}`.toUpperCase();
  if (/^#[0-9a-f]{6}$/i.test(v)) return v.toUpperCase();
  return v.toLowerCase();
}

function parseAttrs(src) {
  const attrs = {};
  const re = /([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
  let m;
  while ((m = re.exec(src))) attrs[m[1]] = m[2] ?? m[3];
  // Inline style="fill:#fff;stroke:none" wins over presentation attributes.
  if (attrs.style) {
    for (const decl of attrs.style.split(';')) {
      const i = decl.indexOf(':');
      if (i > 0) attrs[decl.slice(0, i).trim()] = decl.slice(i + 1).trim();
    }
    delete attrs.style;
  }
  return attrs;
}

function parseViewBox(rootAttrs, file) {
  if (rootAttrs.viewBox) {
    const vb = rootAttrs.viewBox.trim().split(/[\s,]+/).map(Number);
    if (vb.length === 4 && vb.every(Number.isFinite) && vb[2] > 0 && vb[3] > 0) return vb;
  }
  const w = parseFloat(rootAttrs.width);
  const h = parseFloat(rootAttrs.height);
  if (w > 0 && h > 0) return [0, 0, w, h];
  throw new FaceError(`${file}: missing or invalid viewBox`);
}

function paint(value, palette, file, prop) {
  if (value === undefined) return undefined;
  const c = normaliseColour(value);
  if (c === 'none' || c === 'transparent') return 'none';
  const slot = palette.indexOf(c);
  if (slot >= 0) return slot;
  warn(`${file}: ${prop} ${value} is not in the set palette; it will not follow the colors prop`);
  return c;
}

function parseSvg(src, file, palette) {
  let s = src
    .replace(/<\?xml[\s\S]*?\?>/g, '')
    .replace(/<!DOCTYPE[\s\S]*?>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '');
  for (const tag of IGNORED_BLOCKS) {
    s = s.replace(new RegExp(`<${tag}[\\s>][\\s\\S]*?</${tag}>`, 'gi'), '');
  }

  const root = /<svg\b([^>]*)>([\s\S]*)<\/svg>/i.exec(s);
  if (!root) throw new FaceError(`${file}: no <svg> root element`);
  const viewBox = parseViewBox(parseAttrs(root[1]), file);

  const shapes = [];
  const tagRe = /<\s*(\/?)\s*([\w:-]+)([^>]*?)(\/?)\s*>/g;
  let m;
  while ((m = tagRe.exec(root[2]))) {
    const [, closing, tag, attrSrc, selfClosing] = m;
    const name = tag.toLowerCase();
    if (closing) {
      if (SHAPE_TAGS.has(name)) continue; // <path ...></path>
      throw new FaceError(`${file}: unsupported element </${tag}>`);
    }
    if (!SHAPE_TAGS.has(name)) {
      throw new FaceError(
        `${file}: unsupported element <${tag}>. Faces must be flat shapes only ` +
          `(${[...SHAPE_TAGS].join(', ')}). Ungroup and flatten the file (e.g. with SVGO or Inkscape) and remove gradients, masks, images and text.`,
      );
    }
    if (!selfClosing && !new RegExp(`^\\s*</\\s*${tag}\\s*>`).test(root[2].slice(tagRe.lastIndex))) {
      throw new FaceError(`${file}: <${tag}> must be empty or self-closing`);
    }

    const attrs = parseAttrs(attrSrc);
    const shape = { t: name, a: {} };
    for (const [k, v] of Object.entries(attrs)) {
      if (GEOMETRY_ATTRS.has(k) || STYLE_ATTRS.has(k)) shape.a[k] = v.replace(/\s+/g, ' ').trim();
      else if (k !== 'fill' && k !== 'stroke' && k !== 'id' && k !== 'class') {
        warn(`${file}: dropped attribute ${k} on <${tag}>`);
      }
    }
    if (attrs.fill === undefined && name !== 'line' && name !== 'polyline') {
      warn(`${file}: <${tag}> has no fill, SVG default black is used`);
      attrs.fill = '#000000';
    }
    const f = paint(attrs.fill, palette, file, 'fill');
    const st = paint(attrs.stroke, palette, file, 'stroke');
    if (f !== undefined) shape.f = f;
    if (st !== undefined && st !== 'none') shape.s = st;
    shapes.push(shape);
  }
  if (shapes.length === 0) throw new FaceError(`${file}: contains no shapes`);
  checkSafeZone(file, viewBox, shapes);
  return { viewBox, shapes };
}

/** Warns when polygon/polyline points fall outside the circle the avatar is cropped to. */
function checkSafeZone(file, [minX, minY, w, h], shapes) {
  const cx = minX + w / 2;
  const cy = minY + h / 2;
  const limit = (Math.min(w, h) / 2) * 0.94;
  let worst = 0;
  for (const s of shapes) {
    if (!s.a.points || s.a.transform) continue;
    const n = s.a.points.trim().split(/[\s,]+/).map(Number);
    for (let i = 0; i + 1 < n.length; i += 2) worst = Math.max(worst, Math.hypot(n[i] - cx, n[i + 1] - cy));
  }
  if (worst > limit) {
    warn(`${file}: artwork reaches ${worst.toFixed(0)} from the centre; edges may be cropped by the circle (keep within ${limit.toFixed(0)})`);
  }
}

function faceId(file) {
  return basename(file, '.svg')
    .replace(/^\d+[\s_-]*/, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

const ident = (name) => name.replace(/[-_\s]+(\w)/g, (_, c) => c.toUpperCase()).replace(/[^\w$]/g, '');

function buildSet(dir) {
  const setName = basename(dir);
  const config = JSON.parse(readFileSync(join(dir, 'set.json'), 'utf8'));
  const palette = (config.palette ?? []).map(normaliseColour);
  const backgrounds = config.backgrounds ?? [];
  if (palette.length === 0) throw new FaceError(`${setName}/set.json: palette is empty`);
  if (backgrounds.length === 0) throw new FaceError(`${setName}/set.json: backgrounds is empty`);

  const svgDir = join(dir, 'svgs');
  const files = readdirSync(svgDir).filter((f) => f.toLowerCase().endsWith('.svg')).sort();
  const seen = new Map();
  const faces = files.map((file) => {
    const id = faceId(file);
    if (!id) throw new FaceError(`${setName}/${file}: cannot derive a face id from the file name`);
    if (seen.has(id)) throw new FaceError(`${setName}: ${file} and ${seen.get(id)} both give face id "${id}"`);
    seen.set(id, file);
    return { id, ...parseSvg(readFileSync(join(svgDir, file), 'utf8'), `${setName}/${file}`, palette) };
  });

  const set = { name: config.name ?? setName, palette, backgrounds, faces };
  const varName = ident(set.name);
  const body =
    `// AUTO-GENERATED by scripts/build-faces.mjs from faces/${setName}. Do not edit by hand.\n` +
    `import type { FaceSet } from '../types';\n\n` +
    `export const ${varName}: FaceSet = ${JSON.stringify(set)};\n\n` +
    `export default ${varName};\n`;
  writeFileSync(join(OUT_DIR, `${setName}.ts`), body);
  console.log(`  ${setName}: ${faces.length} faces, ${faces.reduce((n, f) => n + f.shapes.length, 0)} shapes`);
  return { setName, varName, key: set.name };
}

function main() {
  mkdirSync(OUT_DIR, { recursive: true });
  const dirs = readdirSync(FACES_DIR)
    .map((d) => join(FACES_DIR, d))
    .filter((d) => statSync(d).isDirectory())
    .sort();
  console.log('Building face sets');
  const sets = dirs.map(buildSet);

  const index =
    `// AUTO-GENERATED by scripts/build-faces.mjs. Do not edit by hand.\n` +
    `import type { FaceSet } from '../types';\n` +
    sets.map((s) => `import { ${s.varName} } from './${s.setName}';\n`).join('') +
    `\nexport { ${sets.map((s) => s.varName).join(', ')} };\n\n` +
    `/** Built-in face sets, keyed by the name used in the \`variant\` prop. */\n` +
    `export const faceSets: Record<string, FaceSet> = {\n` +
    sets.map((s) => `  ${JSON.stringify(s.key)}: ${s.varName},\n`).join('') +
    `};\n`;
  writeFileSync(join(OUT_DIR, 'index.ts'), index);
  console.log(warnings ? `Done with ${warnings} warning(s).` : 'Done.');
}

try {
  main();
} catch (err) {
  if (err instanceof FaceError) {
    console.error(`\n  x ${err.message}\n`);
    process.exit(1);
  }
  throw err;
}
