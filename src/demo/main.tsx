import { StrictMode, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import Avatar, { faceSets, getFace, toSvg } from '../lib';
import './style.css';

const SAMPLE_NAMES = [
  'Maria Mitchell', 'Salim Ali', 'Janaki Ammal', 'Rachel Carson', 'Gerald Durrell', 'Wangari Maathai',
  'Alexander von Humboldt', 'Anna Mani', 'Jane Goodall', 'Charles Darwin', 'Mary Anning', 'Birbal Sahni',
  'Ada Lovelace', 'Gregor Mendel', 'Kamala Sohonie', 'Carl Linnaeus', 'Beatrix Potter', 'Asima Chatterjee',
  'Rosalind Franklin', 'Alfred Russel Wallace', 'Ynes Mexia', 'Jagadish Chandra Bose', 'Marie Curie', 'Ernst Mayr',
];

function App() {
  const [variant, setVariant] = useState(Object.keys(faceSets)[0]);
  const set = faceSets[variant];
  const [name, setName] = useState('Your name here');
  const [size, setSize] = useState(96);
  const [square, setSquare] = useState(false);
  const [flip, setFlip] = useState(true);
  const [colors, setColors] = useState<string[]>(set.palette);

  const options = { variant, size, square, flip, colors };
  const current = useMemo(() => getFace(name, options), [name, variant, flip, colors.join()]);

  const download = () => {
    const blob = new Blob([toSvg(name, { ...options, size: 256 })], { type: 'image/svg+xml' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${current.face.id}.svg`;
    a.click();
  };

  return (
    <main>
      <header>
        <h1>biodiv-faces</h1>
        <p>Deterministic nature avatars generated from a name.</p>
      </header>

      <section className="controls">
        <label>
          Name
          <input value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label>
          Set
          <select
            value={variant}
            onChange={(e) => {
              setVariant(e.target.value);
              setColors(faceSets[e.target.value].palette);
            }}
          >
            {Object.keys(faceSets).map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </label>
        <label>
          Size {size}px
          <input type="range" min={24} max={160} value={size} onChange={(e) => setSize(+e.target.value)} />
        </label>
        <label className="check">
          <input type="checkbox" checked={square} onChange={(e) => setSquare(e.target.checked)} /> Square
        </label>
        <label className="check">
          <input type="checkbox" checked={flip} onChange={(e) => setFlip(e.target.checked)} /> Allow flip
        </label>
        <div className="palette">
          {colors.map((c, i) => (
            <input
              key={i}
              type="color"
              value={c}
              title={`Palette slot ${i}`}
              onChange={(e) => setColors(colors.map((x, j) => (j === i ? e.target.value : x)))}
            />
          ))}
          <button onClick={() => setColors(set.palette)}>Reset</button>
        </div>
      </section>

      <section className="hero">
        <Avatar name={name} {...options} size={160} title />
        <div>
          <code>{current.face.id}</code>
          <code>{current.background}</code>
          {current.flipped && <code>flipped</code>}
          <button onClick={download}>Download SVG</button>
        </div>
      </section>

      <h2>Sample names</h2>
      <section className="grid">
        {SAMPLE_NAMES.map((n) => (
          <figure key={n}>
            <Avatar name={n} {...options} />
            <figcaption>{n}</figcaption>
          </figure>
        ))}
      </section>

      <h2>
        All faces in “{set.name}” ({set.faces.length})
      </h2>
      <section className="grid gallery">
        {set.faces.map((f, i) => {
          const single = { ...set, faces: [f] };
          return (
            <figure key={f.id}>
              <Avatar
                name={f.id}
                faces={single}
                colors={colors}
                backgrounds={[set.backgrounds[i % set.backgrounds.length]]}
                flip={false}
                size={size}
                square={square}
              />
              <figcaption>{f.id}</figcaption>
            </figure>
          );
        })}
      </section>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
