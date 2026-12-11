# Face sets

Each folder here is a face set:

```
faces/
  wild/
    set.json     # palette, backgrounds, label
    svgs/
      01_bengal_tiger.svg
      02_asian_elephant.svg
      ...
```

After changing anything here, run `npm run faces`. That regenerates
`src/lib/faces/`. Commit both the SVGs and the generated files.

## set.json

```json
{
  "name": "wild",
  "label": "Wild",
  "palette": ["#0D8040", "#A2C93A", "#965526", "#58585A"],
  "backgrounds": ["#FBF6EA", "#F4E9DC", "#EDF1F2", "#E6F0F5", "#F7E8E4", "#EFEDE8"]
}
```

- `name` is the value used in the `variant` prop.
- `palette` lists the colours the artwork uses. A fill or stroke that matches
  slot *n* follows `colors[n]` at runtime. Any other colour stays fixed, and
  the build prints a warning.
- `backgrounds` lists the colours a name can get behind its face. Keep them
  pale and distinct from the palette so the faces stay readable.

## Face ids

A face's id is its file name minus the leading number:
`01_bengal_tiger.svg` → `bengal-tiger`.

The id decides which users get the face. The number only orders the files in
your folder.

- **To redraw a face,** overwrite the file and keep its name. Users keep the
  same face slot and see the new drawing.
- **To replace a face with a different organism,** give the file a new name,
  for example `01_indian_leopard.svg`. Only the users of the old face are
  reshuffled.
- **To add a face,** drop in a new file. About 1 in N users move to it.
- Two files that give the same id stop the build with an error.

## SVG rules

The build keeps the library small by allowing only flat drawings:

- Allowed elements: `polygon`, `polyline`, `path`, `rect`, `circle`,
  `ellipse` and `line`, directly inside `<svg>`.
- Not allowed: groups, `<defs>`, gradients, masks, filters, `<use>`, images
  or text. Ungroup, flatten and inline them first, for example with Inkscape
  (*Path → Object to Path*, then ungroup) or SVGO.
- Colours go in `fill` and `stroke` attributes or an inline `style`. Use the
  set's palette hex values so the colours can be changed at runtime.
- Use the same `viewBox` across the set. The `wild` set uses `0 0 256 256`.
- Keep the artwork inside the circle the avatar is cropped to. For a 256
  canvas, that means within about 120 px of the centre. The build warns about
  polygons that go further.
