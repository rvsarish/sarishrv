// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';

// site.config.ts is imported into the browser bundle (via src/data/data.ts),
// where `process` does not exist. Reading process.env unguarded threw
// "ReferenceError: process is not defined" at module evaluation and left the
// dev-server page blank. These tests pin the guard on both sides.

describe('site.config in a browser-like environment', () => {
  it('resolves defaults when the global `process` is absent', async () => {
    vi.resetModules();
    const original = globalThis.process;
    // Simulate the browser: no process global at all.
    // @ts-expect-error deliberately removing a Node global for the test.
    delete globalThis.process;
    try {
      const mod = await import('./site.config');
      expect(mod.siteConfig.owner).toBe('rvsarish');
      expect(mod.siteConfig.repository).toBe('sarishrv');
      expect(mod.siteConfig.base).toBe('/sarishrv/');
      expect(mod.sitePageUrl).toBe('https://rvsarish.github.io/sarishrv/');
    } finally {
      globalThis.process = original;
      vi.resetModules();
    }
  });

  it('resolves defaults when process.env is missing', async () => {
    vi.resetModules();
    const original = globalThis.process;
    // @ts-expect-error simulating a partial process global (as Vite can inline).
    globalThis.process = undefined;
    try {
      const mod = await import('./site.config');
      expect(mod.siteConfig.owner).toBe('rvsarish');
      expect(mod.sitePageUrl).toBe('https://rvsarish.github.io/sarishrv/');
    } finally {
      globalThis.process = original;
      vi.resetModules();
    }
  });
});

describe('site.config in Node build environments', () => {
  it('still honours environment overrides', async () => {
    vi.resetModules();
    const previous = {
      GITHUB_REPOSITORY: process.env['GITHUB_REPOSITORY'],
      SITE_BASE: process.env['SITE_BASE'],
      SITE_URL: process.env['SITE_URL'],
    };
    process.env['GITHUB_REPOSITORY'] = 'stranger/their-repo';
    process.env['SITE_BASE'] = '/their-repo/';
    process.env['SITE_URL'] = 'https://stranger.example.com';
    try {
      const mod = await import('./site.config');
      expect(mod.siteConfig.owner).toBe('stranger');
      expect(mod.siteConfig.repository).toBe('their-repo');
      expect(mod.siteConfig.base).toBe('/their-repo/');
      expect(mod.sitePageUrl).toBe('https://stranger.example.com/');
    } finally {
      for (const [key, value] of Object.entries(previous)) {
        if (value === undefined) delete process.env[key];
        else process.env[key] = value;
      }
      vi.resetModules();
    }
  });
});
