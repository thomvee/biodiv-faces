/** A palette slot index, or a literal CSS colour that ignores the `colors` prop. */
export type Paint = number | string;

export type ShapeTag = 'polygon' | 'polyline' | 'path' | 'rect' | 'circle' | 'ellipse' | 'line';

export interface FaceShape {
  /** Element name. */
  t: ShapeTag;
  /** Geometry and non-colour presentation attributes, as in the source SVG. */
  a: Record<string, string>;
  /** Fill. */
  f?: Paint;
  /** Stroke. */
  s?: Paint;
}

export interface Face {
  /** Stable id. Decides which names get this face, so keep it when redrawing. */
  id: string;
  /** [minX, minY, width, height] */
  viewBox: [number, number, number, number] | number[];
  shapes: FaceShape[];
}

export interface FaceSet {
  name: string;
  /** Default colour for each palette slot. */
  palette: string[];
  /** Background colours, one picked per name. */
  backgrounds: string[];
  faces: Face[];
}

export interface FaceOptions {
  /** Name of a built-in face set. Defaults to "wild". Ignored when `faces` is given. */
  variant?: string;
  /** A custom face set, e.g. one compiled for a sister portal. */
  faces?: FaceSet;
  /** Override palette slots in order. Missing slots keep the set's default colour. */
  colors?: string[];
  /** Override the background colours a name can get. */
  backgrounds?: string[];
  /** Allow mirroring the face for extra variety. Default true. */
  flip?: boolean;
}

export interface RenderOptions extends FaceOptions {
  /** Width and height. Number means px. Default 40. */
  size?: number | string;
  /** Square instead of circle. Default false. */
  square?: boolean;
  /** Add a <title> with the name for screen readers and tooltips. Default false. */
  title?: boolean;
  /** Id used for the circular clip path. Must be unique per avatar on a page. */
  id?: string;
}

export interface ResolvedFace {
  face: Face;
  background: string;
  flipped: boolean;
  /** Final colour for each palette slot. */
  colors: string[];
  /** Face set the face was taken from. */
  set: FaceSet;
}

/** Framework-free description of the avatar SVG. */
export interface AvatarNode {
  tag: string;
  attrs: Record<string, string | number>;
  children?: Array<AvatarNode | string>;
}
