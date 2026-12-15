import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { palette, paletteTokens } from './palette';

// R-9 token parity: every canvas colour in palette.ts must equal the design
// token it claims to mirror in foundations.css. The stylesheet is parsed
// directly because jsdom does not resolve custom properties from CSS.

const tokensCss = readFileSync(
  path.resolve(import.meta.dirname, '../styles/foundations.css'),
  'utf8',
);

function tokenValue(token: string): string {
  const match = tokensCss.match(new RegExp(`${token}:\\s*([^;]+);`));
  expect(match, `token ${token} not found in foundations.css`).toBeDefined();
  return match![1]!.trim();
}

describe('canvas palette token parity', () => {
  for (const [key, token] of Object.entries(paletteTokens)) {
    it(`palette.${key} matches ${token} in foundations.css`, () => {
      expect(palette[key as keyof typeof palette]).toBe(tokenValue(token));
    });
  }
});
