import * as React from 'react';
import { buildAvatar } from './core';
import type { AvatarNode, RenderOptions } from './types';

export * from './core';

export interface AvatarProps
  extends RenderOptions,
    Omit<React.SVGProps<SVGSVGElement>, keyof RenderOptions | 'ref' | 'children'> {
  /** Text the avatar is generated from, usually a user name or id. */
  name?: string;
}

const KEEP_HYPHEN = /^(data|aria)-/;
const reactAttr = (key: string) =>
  KEEP_HYPHEN.test(key) ? key : key.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());

function toReact(node: AvatarNode | string, key?: number): React.ReactNode {
  if (typeof node === 'string') return node;
  const props: Record<string, unknown> = { key };
  for (const [k, v] of Object.entries(node.attrs)) props[reactAttr(k)] = v;
  return React.createElement(node.tag, props, ...(node.children ?? []).map((c, i) => toReact(c, i)));
}

/**
 * A deterministic nature avatar for `name`.
 *
 * ```tsx
 * <Avatar name="Maria Mitchell" size={40} />
 * ```
 */
export function Avatar({
  name = 'biodiv-faces',
  variant,
  faces,
  colors,
  backgrounds,
  flip,
  size,
  square,
  title,
  id,
  ...svgProps
}: AvatarProps) {
  const reactId = React.useId();
  const tree = React.useMemo(
    () =>
      buildAvatar(name, {
        variant,
        faces,
        colors,
        backgrounds,
        flip,
        size,
        square,
        title,
        id: id ?? `bf${reactId}`,
      }),
    // colors/backgrounds are compared by value so inline arrays don't re-render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [name, variant, faces, colors?.join(), backgrounds?.join(), flip, size, square, title, id, reactId],
  );
  const svg = toReact(tree) as React.ReactElement;
  return React.cloneElement(svg, svgProps);
}

export default Avatar;
