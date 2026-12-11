import { describe, expect, it } from 'vitest';
import { faceSets, getFace, hash32, toSvg, wild } from '../src/lib/core';
import type { FaceSet } from '../src/lib/types';

const names = Array.from({ length: 5000 }, (_, i) => `user-${i}@example.org`);

describe('hash32', () => {
  it('is stable across releases (changing it changes every avatar)', () => {
    expect(hash32('')).toBe(hash32('', 0));
    expect([hash32('a'), hash32('Maria Mitchell'), hash32('Maria Mitchell', 1)]).toMatchInlineSnapshot(`
      [
        444641715,
        1611027103,
        708836033,
      ]
    `);
  });
});

describe('getFace', () => {
  it('is deterministic', () => {
    for (const n of names.slice(0, 200)) {
      expect(getFace(n)).toEqual(getFace(n));
      expect(toSvg(n)).toBe(toSvg(n));
    }
  });

  it('uses every face, roughly evenly', () => {
    const counts = new Map<string, number>();
    for (const n of names) {
      const id = getFace(n).face.id;
      counts.set(id, (counts.get(id) ?? 0) + 1);
    }
    expect(counts.size).toBe(wild.faces.length);
    const expected = names.length / wild.faces.length;
    for (const c of counts.values()) {
      expect(c).toBeGreaterThan(expected * 0.6);
      expect(c).toBeLessThan(expected * 1.4);
    }
  });

  it('keeps assignments when a face is added (only ~1/N move, all to the new face)', () => {
    const extra = { id: 'new-face', viewBox: [0, 0, 256, 256], shapes: wild.faces[0].shapes };
    const grown: FaceSet = { ...wild, faces: [...wild.faces, extra] };
    let moved = 0;
    for (const n of names) {
      const before = getFace(n).face.id;
      const after = getFace(n, { faces: grown }).face.id;
      if (before !== after) {
        moved++;
        expect(after).toBe('new-face');
      }
    }
    expect(moved / names.length).toBeLessThan(2 / grown.faces.length);
  });

  it('keeps assignments when a face is redrawn or files are reordered', () => {
    const redrawn: FaceSet = {
      ...wild,
      faces: [...wild.faces]
        .reverse()
        .map((f) => (f.id === 'bengal-tiger' ? { ...f, shapes: wild.faces[1].shapes } : f)),
    };
    for (const n of names.slice(0, 1000)) {
      expect(getFace(n, { faces: redrawn }).face.id).toBe(getFace(n).face.id);
    }
  });

  it('only moves the users of a removed face', () => {
    const shrunk: FaceSet = { ...wild, faces: wild.faces.filter((f) => f.id !== 'gaur') };
    for (const n of names.slice(0, 1000)) {
      const before = getFace(n).face.id;
      if (before !== 'gaur') expect(getFace(n, { faces: shrunk }).face.id).toBe(before);
    }
  });

  it('applies colour overrides by palette slot', () => {
    const r = getFace('x', { colors: ['#111111', undefined as unknown as string] });
    expect(r.colors[0]).toBe('#111111');
    expect(r.colors[1]).toBe(wild.palette[1]);
  });

  it('falls back to the default set for an unknown variant', () => {
    expect(getFace('x', { variant: 'nope' }).set).toBe(faceSets.wild);
  });

  it('can disable flipping', () => {
    expect(names.slice(0, 100).some((n) => getFace(n).flipped)).toBe(true);
    expect(names.slice(0, 100).every((n) => !getFace(n, { flip: false }).flipped)).toBe(true);
  });
});

describe('toSvg', () => {
  it('renders a self-contained svg', () => {
    const svg = toSvg('Maria Mitchell', { size: 64, title: true });
    expect(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"')).toBe(true);
    expect(svg).toContain('width="64"');
    expect(svg).toContain('<title>Maria Mitchell</title>');
    expect(svg).toContain('clip-path="url(#');
    expect(toSvg('Maria Mitchell', { square: true })).not.toContain('clipPath');
  });

  it('escapes the name', () => {
    expect(toSvg('<script>&', { title: true })).toContain('<title>&lt;script&gt;&amp;</title>');
  });

  it('recolours palette shapes', () => {
    const svg = toSvg('Maria Mitchell', { colors: ['#FF0000', '#FF0000', '#FF0000', '#FF0000'] });
    for (const c of wild.palette) expect(svg).not.toContain(c);
  });
});
