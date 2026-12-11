import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { SampleFile } from '../src/rgs/demoBackend';
import type { BetModeName } from '../src/game/types';

export function loadSample(mode: BetModeName): SampleFile {
  const p = fileURLToPath(new URL(`../public/books/sample_${mode}.json`, import.meta.url));
  return JSON.parse(readFileSync(p, 'utf8')) as SampleFile;
}

export function memoryStorage() {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
}

/** Deterministic RNG for tests. */
export function lcg(seed = 1) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
