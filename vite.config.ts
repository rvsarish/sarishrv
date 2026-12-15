import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import type { Plugin } from 'vite';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { siteContent } from './src/data/data';
import { transformMetadata } from './src/metadata';
import { siteConfig, sitePageUrl } from './src/site.config';

const assetFile = (name: string) => fileURLToPath(new URL(`./src/assets/${name}`, import.meta.url));
// Fixed for subpath builds. Nothing here publishes or deploys the site.
const effectiveBase = process.env.SITE_BASE ?? (process.env.GITHUB_ACTIONS === 'true' ? siteConfig.base : '/');
const effectivePageUrl = effectiveBase === '/'
  ? sitePageUrl
  : `https://${siteConfig.owner}.github.io${effectiveBase.replace(/\/$/, '')}/`;

function contentMetadata(): Plugin {
  let serving = false;
  let base = '/';
  return {
    name: 'content-metadata',
    config(_, { command }) { serving = command === 'serve'; },
    configResolved(config) { base = config.base; },
    transformIndexHtml(html) {
      // Vite only replaces %BASE_URL% after the raw HTML has traversed the
      // non-post hooks. Resolve it ourselves alongside the metadata tokens;
      // replacing the whole HTML with an unresolved token makes Vite fall
      // back to publishing the raw source and suppresses its script injection.
      const withBase = html.replaceAll('%BASE_URL%', base);
      // Source paths are handled by Vite in development; social metadata uses
      // the stable root-relative asset emitted for production crawlers.
      const imagePath = serving ? '/src/assets/og-image.png' : '/og-image.png';
      return transformMetadata(withBase, siteContent, new URL(imagePath, effectivePageUrl).href);
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'og-image.png', source: readFileSync(assetFile('og-image.png')) });
    },
  };
}

function generatedDeploymentFiles(): Plugin {
  let base = '/';
  const manifest = (development: boolean) => {
    const icon = (name: string) => development ? `/src/assets/${name}` : `${base}${name}`;
    return JSON.stringify({
      name: `${siteContent.profile.name} — ${siteContent.profile.role}`,
      short_name: siteContent.profile.name,
      description: siteContent.metadata.description,
      start_url: './',
      scope: './',
      display: 'standalone',
      background_color: '#0b0d11',
      theme_color: '#0b0d11',
      icons: [
        { src: icon('icon-192.png'), sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: icon('icon-512.png'), sizes: '512x512', type: 'image/png', purpose: 'any' },
        { src: icon('favicon.svg'), sizes: 'any', type: 'image/svg+xml' },
      ],
    }, null, 2);
  };
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url>\n    <loc>${sitePageUrl}</loc>\n    <changefreq>monthly</changefreq>\n    <priority>1.0</priority>\n  </url>\n</urlset>\n`;
  const robots = `User-agent: *\nAllow: /\n\nSitemap: ${sitePageUrl}sitemap.xml\n`;
  return {
    name: 'generate-deployment-files',
    configResolved(config) { base = config.base; },
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const name = request.url?.replace(/^\//, '').split('?')[0];
        if (name === 'sitemap.xml' || name === 'robots.txt') {
          response.setHeader('Content-Type', 'application/xml');
          response.end(name === 'sitemap.xml' ? sitemap : robots);
        } else if (name === 'site.webmanifest') {
          response.setHeader('Content-Type', 'application/manifest+json');
          response.end(manifest(true));
        } else next();
      });
    },
    generateBundle() {
      // Stable absolute-link targets, separate from hashed HTML/CSS resources.
      for (const name of ['icon-192.png', 'icon-512.png', 'favicon.svg']) {
        this.emitFile({ type: 'asset', fileName: name, source: readFileSync(assetFile(name)) });
      }
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemap });
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robots });
      this.emitFile({ type: 'asset', fileName: 'site.webmanifest', source: manifest(false) });
    },
  };
}

export default defineConfig({
  base: effectiveBase,
  plugins: [react(), contentMetadata(), generatedDeploymentFiles()],
  server: { host: '127.0.0.1', port: 5173, strictPort: true },
  preview: { host: 'localhost' },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
    css: false,
  },
});
