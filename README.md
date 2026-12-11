# biodiv-faces

Nature-themed SVG avatars generated from a name. Give it a user name, email or
id, and it always draws the same face: an animal, plant, fungus or other
organism on a soft background.

**[Try the playground →](https://thomvee.github.io/biodiv-faces/)**

It's built for biodiversity portals that want something more fitting than
abstract shapes, and works as a near drop-in replacement for
[boring-avatars](https://github.com/boringdesigners/boring-avatars).

- **Deterministic.** The same name always gives the same avatar. Nothing is stored and there are no network requests.
- **Inline SVG.** About 18 KB gzipped for the default set of 97 faces, with no runtime dependencies.
- **Recolourable.** Faces use palette slots, so a portal can apply its own brand colours.
- **Extendable.** You can add, redraw or remove faces without reshuffling everyone's avatar (see [How names map to faces](#how-names-map-to-faces)).
- **React component or plain string.** The `biodiv-faces/core` entry has no React dependency, so it works on servers and in emails.

## Install

```bash
npm install biodiv-faces
```

## Usage

### React

```tsx
import Avatar from 'biodiv-faces';

<Avatar name="Maria Mitchell" />
<Avatar name="Maria Mitchell" size={64} square title />
<Avatar name="Maria Mitchell" colors={['#1B4D3E', '#8FBF4D', '#7A4A21', '#444444']} />
```

### Without React

```ts
import { toSvg, toDataUri, getFace } from 'biodiv-faces/core';

const svg = toSvg('Maria Mitchell', { size: 80 });   // '<svg ...>...</svg>'
img.src = toDataUri('Maria Mitchell');               // data:image/svg+xml,...
getFace('Maria Mitchell');                           // { face, background, flipped, colors, set }
```

### Props and options

| Prop          | Type               | Default    | Notes |
| ------------- | ------------------ | ---------- | ----- |
| `name`        | `string`           |            | The text the avatar is generated from. |
| `size`        | `number \| string` | `40`       | Width and height. A number means px. |
| `square`      | `boolean`          | `false`    | Square instead of circle. |
| `title`       | `boolean`          | `false`    | Adds a `<title>` with the name. |
| `colors`      | `string[]`         | set palette | Overrides palette slots in order. Missing slots keep the default. |
| `backgrounds` | `string[]`         | set backgrounds | Background colours a name can get. |
| `flip`        | `boolean`          | `true`     | Allows mirroring for extra variety. |
| `variant`     | `string`           | `"wild"`   | A built-in face set. |
| `faces`       | `FaceSet`          |            | A custom face set. Takes priority over `variant`. |
| `id`          | `string`           | auto       | Clip path id. The React component makes one with `useId`. |

Any other prop, such as `className`, `style` or `aria-label`, is passed to the root `<svg>`.

#### Moving from boring-avatars

```diff
- import Avatar from 'boring-avatars';
+ import Avatar from 'biodiv-faces';

- <Avatar name={user.name} variant="beam" colors={palette} size={40} />
+ <Avatar name={user.name} size={40} />
```

`name`, `size`, `square`, `title` and `colors` behave the same way. In
boring-avatars, `variant` chooses a drawing style; here it chooses a face set.
Your old `colors` array won't line up with the new palette slots, so either
drop it or pass four colours that suit the faces.

## The default set: `wild`

Ninety-seven flat, geometric organisms: mammals, birds, reptiles and amphibians,
arthropods, crustaceans, fish, molluscs, corals, sponges and echinoderms, fungi
and lichens, plants, and others.

| Slot | Colour    | Role |
| ---- | --------- | ---- |
| 0    | `#0D8040` | deep green |
| 1    | `#A2C93A` | lime green |
| 2    | `#965526` | earthy brown |
| 3    | `#58585A` | charcoal grey |

Each name also gets one of six pale backgrounds, and may be mirrored. Together
that gives 97 × 6 × 2 = 1,164 combinations.

## How names map to faces

1. **Face:** rendezvous hashing. Every face gets the score
   `hash32(name + "\0" + face.id)`, and the face with the highest score wins.
2. **Background:** `backgrounds[hash32(name, 1) % backgrounds.length]`.
3. **Flip:** `hash32(name, 2) & 1`.

`hash32` is 32-bit FNV-1a over UTF-16 code units, followed by the MurmurHash3
`fmix32` step (see [`src/lib/utilities.ts`](src/lib/utilities.ts)). To render
identical avatars in another language, such as a Java or Python backend, port
these few lines.

What this means for maintaining a set:

| Change | Effect on existing users |
| ------ | ------------------------ |
| Redraw a face (keep its file name) | They keep the same face, with the new drawing. |
| Rename or renumber files without changing the id | None. File order doesn't matter. |
| Add a face | About 1 in N users move, all of them to the new face. |
| Remove a face | Only that face's users move. |
| Change the id (the file name after its number) | That face's users are reshuffled. |
| Change the list of backgrounds | Backgrounds change for many users. Faces stay. |

## Adding or swapping faces

See [`faces/README.md`](faces/README.md). In short:

1. Put SVGs in `faces/<set>/svgs/` and set the palette in `faces/<set>/set.json`.
2. Run `npm run faces` to regenerate `src/lib/faces/*.ts`.
3. Check the result in the playground with `npm run dev`.

To give a sister portal its own set, add a folder such as `faces/marine/`. It
becomes available as `variant="marine"`. You can also build a `FaceSet` object
yourself and pass it as `faces`.

## Development

```bash
npm install
npm run dev        # playground at http://localhost:5173
npm test           # determinism, distribution and stability tests
npm run build      # dist/ (ESM + CJS + types)
```

## Credits

The API follows [boring-avatars](https://github.com/boringdesigners/boring-avatars) by Boring Designers.

## License

[MIT](LICENSE)
