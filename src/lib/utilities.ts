/**
 * 32-bit FNV-1a over UTF-16 code units, finished with the MurmurHash3 fmix32
 * avalanche step. Small, fast and well mixed, so names that differ by one
 * character land far apart. Ports to other languages must hash UTF-16 code
 * units (JavaScript's charCodeAt) to produce the same avatars.
 */
export function hash32(input: string, seed = 0): number {
  let h = (0x811c9dc5 ^ seed) >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}

/**
 * Rendezvous (highest random weight) choice: every key gets a score from the
 * name, and the highest score wins. Adding a key only moves the names whose
 * new top score is that key (about 1 in N), and removing a key only moves the
 * names that had it. Every other name keeps its pick, so the set can grow
 * without reshuffling everyone.
 */
export function rendezvous<T>(name: string, items: readonly T[], keyOf: (item: T) => string): T {
  if (items.length === 0) throw new Error('biodiv-faces: cannot choose from an empty list');
  let best = items[0];
  let bestKey = keyOf(best);
  let bestScore = hash32(`${name}\u0000${bestKey}`);
  for (let i = 1; i < items.length; i++) {
    const key = keyOf(items[i]);
    const score = hash32(`${name}\u0000${key}`);
    if (score > bestScore || (score === bestScore && key < bestKey)) {
      best = items[i];
      bestKey = key;
      bestScore = score;
    }
  }
  return best;
}

const ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};
export const escapeXml = (value: string): string => value.replace(/[&<>"']/g, (c) => ESCAPES[c]);
