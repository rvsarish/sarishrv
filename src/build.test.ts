import { fileURLToPath } from 'node:url';

// @vitest-environment node
import { build } from 'vite';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';

// Build and alternate-host-environment tests.
//
// These explicitly build through Vite's Node API, asserting the generated
// `dist/` output. They catch wrong base paths, sitemap/manifest URLs, and
// relocated font/image URLs that component-only tests miss.

const projectRoot = fileURLToPath(new URL('..', import.meta.url));
const distDir = path.join(projectRoot, 'dist');

async function buildSite(environment: Record<string, string> = {}) {
  const previous: Record<string, string | undefined> = {};
  // These are production builds, but Vitest runs with NODE_ENV=test, which
  // would otherwise resolve React's development build (~490 kB) and trip the
  // 500 kB chunk warning. Pin NODE_ENV so tests bundle what ships.
  const env: Record<string, string> = { NODE_ENV: 'production', ...environment };
  for (const key of Object.keys(env)) {
    previous[key] = process.env[key];
    process.env[key] = env[key];
  }
  try {
    await build({ configFile: path.join(projectRoot, 'vite.config.ts') });
  } finally {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

function readDist(relativePath: string) {
  return readFileSync(path.join(distDir, relativePath), 'utf8');
}

const ownerIdentity = { GITHUB_ACTIONS: 'true', GITHUB_REPOSITORY: 'rvsarish/sarishrv' };

afterAll(async () => {
  // Restore the normal local-host build after the alternate-host test.
  if (existsSync(distDir)) {
    await buildSite(ownerIdentity);
  }
});

describe('build integration', () => {
  it('builds and emits the expected artifact set', async () => {
    await buildSite(ownerIdentity);
    expect(existsSync(path.join(distDir, 'index.html'))).toBe(true);
    expect(existsSync(path.join(distDir, 'robots.txt'))).toBe(true);
    expect(existsSync(path.join(distDir, 'sitemap.xml'))).toBe(true);
    expect(existsSync(path.join(distDir, 'site.webmanifest'))).toBe(true);
  });

  it('emits asset URLs under the repository base path', async () => {
    await buildSite(ownerIdentity);
    const html = readDist('index.html');
    // The Vite base path must prefix every bundled asset reference.
    expect(html).toContain('src="/sarishrv/assets/');
    // All Vite placeholders must become usable deployment URLs.
    expect(html).toContain('<link rel="manifest" href="/sarishrv/site.webmanifest" />');
    expect(html).not.toMatch(/%(?:BASE_URL|SITE_[A-Z_]+)%/);
  });

  it('emits relocated images, fonts, and resolved deployment URLs', async () => {
    await buildSite(ownerIdentity);
    const html = readDist('index.html');
    const manifest = JSON.parse(readDist('site.webmanifest')) as { icons: { src: string }[]; start_url: string };
    const assetFiles = readdirSync(path.join(distDir, 'assets'));
    const cssFile = assetFiles.find((file) => file.endsWith('.css') && file.startsWith('index-'));
    expect(cssFile).toBeDefined();
    const css = readDist(`assets/${cssFile}`);
    const urls = Array.from(css.matchAll(/url\(([^)]+)\)/g), ([, url]) => url);
    const fontUrls = urls.filter((url) => url.endsWith('.woff2'));
    expect(fontUrls).toHaveLength(20);
    expect(fontUrls.every((url) => url.startsWith('/sarishrv/assets/'))).toBe(true);
    for (const url of fontUrls) expect(existsSync(path.join(distDir, url.replace('/sarishrv/', '')))).toBe(true);
    expect(manifest.icons.every((icon) => icon.src.startsWith('/sarishrv/'))).toBe(true);
    expect(manifest.start_url).toBe('./');
    expect(html).toContain('https://rvsarish.github.io/sarishrv/og-image.png');
    expect(existsSync(path.join(distDir, 'og-image.png'))).toBe(true);
    expect(readdirSync(path.join(distDir, 'assets'))).not.toContain('public');
  });

  it('bakes the sitemap, robots, and manifest identity', async () => {
    await buildSite(ownerIdentity);
    expect(readDist('sitemap.xml')).toContain('https://rvsarish.github.io/sarishrv/');
    expect(readDist('robots.txt')).toContain('https://rvsarish.github.io/sarishrv/sitemap.xml');
    expect(readDist('site.webmanifest')).not.toMatch(/%SITE_/);
  });

  it('resolves no metadata placeholders in the built html', async () => {
    await buildSite(ownerIdentity);
    expect(readDist('index.html')).not.toMatch(/%SITE_[A-Z_]+%/);
  });
});

describe('alternate host configuration', () => {
  it('builds a different host without upstream identity in the output', async () => {
    await buildSite({
      GITHUB_ACTIONS: 'true',
      GITHUB_REPOSITORY: 'stranger/their-repo',
      SITE_URL: 'https://stranger.example.com',
    });

    const html = readDist('index.html');
    const sitemap = readDist('sitemap.xml');
    const robots = readDist('robots.txt');
    const manifest = readDist('site.webmanifest');

    // Host identity must follow configuration, not the owner's repository.
    expect(html).toContain('src="/their-repo/assets/');
    expect(sitemap).toContain('https://stranger.example.com/');
    expect(robots).toContain('https://stranger.example.com/sitemap.xml');

    // Alternate-host output must not carry the configured default identity.
    // Personal content remains unchanged by this build configuration.
    for (const [name, output] of [['html', html], ['sitemap', sitemap], ['robots', robots], ['manifest', manifest]] as const) {
      expect(output, `${name} output`).not.toContain('rvsarish.github.io');
      // The bare base path collides with the author's LinkedIn slug
      // (linkedin.com/in/sarishrv/), so assert the full upstream page URL.
      expect(output, `${name} output`).not.toContain('rvsarish.github.io/sarishrv');
    }
  });
});
