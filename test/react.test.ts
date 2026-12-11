import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import Avatar, { toSvg } from '../src/lib/index';

describe('<Avatar>', () => {
  it('renders the same drawing as toSvg', () => {
    const html = renderToStaticMarkup(createElement(Avatar, { name: 'Maria Mitchell', square: true, size: 48 }));
    // React writes empty elements as <rect></rect>; toSvg writes <rect/>.
    expect(html.replace(/><\/(rect|polygon|polyline|path|circle|ellipse|line)>/g, '/>')).toBe(toSvg('Maria Mitchell', { square: true, size: 48 }));
  });

  it('passes extra props to the root svg', () => {
    const html = renderToStaticMarkup(
      createElement(Avatar, { name: 'A', className: 'avatar', 'aria-label': 'A' }),
    );
    expect(html).toContain('class="avatar"');
    expect(html).toContain('aria-label="A"');
    expect(html).toContain('clip-path="url(#bf');
  });
});
