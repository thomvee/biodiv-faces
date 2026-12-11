import { faceSets } from './faces';
import type {
  AvatarNode,
  FaceOptions,
  FaceSet,
  Paint,
  RenderOptions,
  ResolvedFace,
} from './types';
import { escapeXml, hash32, rendezvous } from './utilities';

export * from './types';
export * from './faces';
export { hash32, rendezvous } from './utilities';

export const DEFAULT_VARIANT = 'wild';
export const DEFAULT_SIZE = 40;

/** Returns the face set selected by `faces` or `variant`, falling back to the default set. */
export function resolveSet(options: Pick<FaceOptions, 'faces' | 'variant'> = {}): FaceSet {
  if (options.faces) return options.faces;
  return (options.variant && faceSets[options.variant]) || faceSets[DEFAULT_VARIANT];
}

/**
 * Works out which face, background and orientation a name gets.
 * The same name and options always give the same result.
 */
export function getFace(name: string, options: FaceOptions = {}): ResolvedFace {
  const set = resolveSet(options);
  if (set.faces.length === 0) throw new Error(`biodiv-faces: face set "${set.name}" has no faces`);

  const face = rendezvous(name, set.faces, (f) => f.id);
  const backgrounds = options.backgrounds?.length ? options.backgrounds : set.backgrounds;
  const background = backgrounds[hash32(name, 1) % backgrounds.length];
  const flipped = options.flip !== false && (hash32(name, 2) & 1) === 1;
  const colors = set.palette.map((c, i) => options.colors?.[i] || c);

  return { face, background, flipped, colors, set };
}

const paintValue = (p: Paint, colors: string[]): string =>
  typeof p === 'number' ? colors[p] ?? colors[0] : p;

const toId = (raw: string) => raw.replace(/[^a-zA-Z0-9_-]/g, '');

/** Builds the avatar as a plain tree, shared by the string and React renderers. */
export function buildAvatar(name: string, options: RenderOptions = {}): AvatarNode {
  const { face, background, flipped, colors } = getFace(name, options);
  const size = options.size ?? DEFAULT_SIZE;
  const [minX, minY, w, h] = face.viewBox;

  const shapes: AvatarNode[] = face.shapes.map((shape) => {
    const attrs: Record<string, string> = { ...shape.a };
    if (shape.f !== undefined) attrs.fill = paintValue(shape.f, colors);
    if (shape.s !== undefined) attrs.stroke = paintValue(shape.s, colors);
    return { tag: shape.t, attrs };
  });

  const art: AvatarNode = flipped
    ? { tag: 'g', attrs: { transform: `matrix(-1 0 0 1 ${2 * minX + w} 0)` }, children: shapes }
    : { tag: 'g', attrs: {}, children: shapes };

  const bg: AvatarNode = {
    tag: 'rect',
    attrs: { x: minX, y: minY, width: w, height: h, fill: background },
  };

  const children: AvatarNode[] = [];
  if (options.title) children.push({ tag: 'title', attrs: {}, children: [name] });

  if (options.square) {
    children.push(bg, art);
  } else {
    const clipId = toId(options.id ?? `bf-${hash32(name, 3).toString(36)}-${face.id}`);
    children.push(
      {
        tag: 'clipPath',
        attrs: { id: clipId },
        children: [{ tag: 'rect', attrs: { x: minX, y: minY, width: w, height: h, rx: w / 2, ry: h / 2 } }],
      },
      { tag: 'g', attrs: { 'clip-path': `url(#${clipId})` }, children: [bg, art] },
    );
  }

  return {
    tag: 'svg',
    attrs: {
      xmlns: 'http://www.w3.org/2000/svg',
      viewBox: `${minX} ${minY} ${w} ${h}`,
      width: size,
      height: size,
      fill: 'none',
      role: 'img',
      'data-face': face.id,
    },
    children,
  };
}

function serialise(node: AvatarNode | string): string {
  if (typeof node === 'string') return escapeXml(node);
  const attrs = Object.entries(node.attrs)
    .map(([k, v]) => ` ${k}="${escapeXml(String(v))}"`)
    .join('');
  const kids = node.children?.map(serialise).join('') ?? '';
  if (!kids && node.tag !== 'g' && node.tag !== 'svg' && node.tag !== 'title') return `<${node.tag}${attrs}/>`;
  return `<${node.tag}${attrs}>${kids}</${node.tag}>`;
}

/** Renders the avatar as an SVG string. Works in Node, browsers and workers. */
export function toSvg(name: string, options: RenderOptions = {}): string {
  return serialise(buildAvatar(name, options));
}

/** Renders the avatar as a `data:image/svg+xml` URI for <img src> or CSS. */
export function toDataUri(name: string, options: RenderOptions = {}): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(toSvg(name, options))}`;
}
