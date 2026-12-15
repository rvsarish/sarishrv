# sarishrv

A personal portfolio built with React 19, TypeScript, Vite, and plain CSS. It is a single-page static site: no backend, database, CMS, or router.

## Requirements

- Node.js 22 or newer, as recorded in `package.json`, and npm.

## Development

Install the locked dependencies, then start the local server:

```bash
npm ci
npm run dev
```

Vite serves the site at `http://127.0.0.1:5173/` with `/` as the local base path.

## Validation and manual builds

```bash
# All local checks; this does not publish or deploy anything.
npm run check

# Individual commands
npm run typecheck
npm run lint
npm test
npm run build
npm run preview
```

`npm run check` runs typechecking, linting, tests, and a production build. Build output goes to the ignored `dist/` directory.

## GitHub Pages deployment

`.github/workflows/deploy-pages.yml` checks and builds the site on every push
to `main`, then publishes **only** the contents of `dist/` to
`https://rvsarish.github.io/sarishrv/`.

Settings → Pages → Build and deployment should use **GitHub Actions** as the
source. Direct from-branch publishing uses Jekyll on the repository root: it
serves the Vite source placeholders verbatim and never generates the compiled
application or the manifest.

Generated files are not checked in to the repository.

## Editing the site

- `src/data/data.ts`: portfolio, experience, project, and contact content.
- `src/content.ts`: TypeScript content schema.
- `src/site.config.ts`: deployment identity and base-path defaults. Read `vite.config.ts` before changing these settings. Environment-variable overrides are intended for specialized builds and tests.
- `src/widgets/`, `src/shared/`, and `src/app.tsx`: UI components and behavior.
- `src/styles/`: font declarations, design tokens, and global styles.

### Naming conventions

- React component modules and tests use PascalCase (`Hero.tsx`, `Hero.test.tsx`); the root entry component uses `app.tsx`.
- TypeScript utilities, styles, images, and fonts use lowercase kebab-case.
- Fonts use `family-weight-style-subset.woff2`, such as `manrope-600-latin.woff2` and `instrument-serif-400-italic-latin.woff2`.
- Font-family names in CSS still use standard typography spelling. Font bytes are unchanged.
- Test files stay beside source modules; common Vitest setup lives in `src/test/`.
- `README.md`, `LICENSE`, `vite.config.ts`, `tsconfig.json`, and similarly standard platform filenames retain their conventional spellings.

- `src/assets/`: page, favicon, and social-card images.
- `src/assets/fonts/`: self-hosted font subsets and their SIL Open Font License.
- `public/`: empty. Add only host-specific files with stable root URLs if publishing manually needs them.

Images and fonts are bundled from `src/assets/` with hashed filenames and correct base-path URLs. Vite also generates the social image, manifest icons, `robots.txt`, `sitemap.xml`, and `site.webmanifest`. Generated copies are not kept in the source tree.

`npm run preview` provides a local production preview and SPA fallback for unknown routes. A static host can need equivalent routing configuration.

## Project structure

```text
src/styles/        Font declarations, tokens, and global styles
src/test/          Shared test setup
src/               React components, content, tests, styles, and images
public/            Empty; optional host-specific root URL files
index.html         Static HTML entry point and metadata placeholders
vite.config.ts     Build, generated metadata, and test configuration
package.json       Dependencies and local project commands
package-lock.json  Reproducible npm dependency resolution
```

## License

MIT. See `LICENSE`. Font licenses are in `src/assets/fonts/sil-open-font-license.txt`.
