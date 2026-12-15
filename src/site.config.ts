/**
 * Deployment identity for the site — the L0 layer. Everything that describes
 * WHERE the site is served and WHO owns it lives here and only here, so a
 * fork edits this file (plus the content file) and nothing else.
 *
 * Values can be overridden by environment variables for specialized local
 * builds and tests. Pushing this repository does not publish the site.
 */

interface SiteConfig {
  /** GitHub account or organization name, e.g. 'rvsarish'. */
  owner: string;
  /** Repository name, e.g. 'sarishrv'. */
  repository: string;
  /**
   * Base path the site is served under. Must match the served URL:
   * '/' for a user/organization root site, '/<repository>/' otherwise.
   */
  base: string;
  /** Absolute origin the site is served from, with no trailing slash. */
  siteUrl: string;
}

function resolveFromEnvironment(): Partial<SiteConfig> {
  // This module is bundled into the browser, where `process` does not exist.
  // Guard the lookup so the client renders; Node build and test runs keep
  // their `process.env` overrides.
  if (typeof process === 'undefined' || !process.env) return {};

  // Optional '<owner>/<repository>' variable used by build-environment tests.
  const githubRepository = process.env['GITHUB_REPOSITORY'];
  const parsed = githubRepository?.split('/');
  return {
    owner: parsed?.[0],
    repository: parsed?.[1],
    base: process.env['SITE_BASE'],
    siteUrl: process.env['SITE_URL'],
  };
}

function normalizeBase(owner: string, repository: string): string {
  // A repository named '<owner>.github.io' is served at the domain root.
  return repository === `${owner}.github.io` ? '/' : `/${repository}/`;
}

const resolved = resolveFromEnvironment();

const owner = resolved.owner ?? 'rvsarish';
const repository = resolved.repository ?? 'sarishrv';
const base = resolved.base ?? normalizeBase(owner, repository);
const siteUrl = resolved.siteUrl ?? `https://${owner}.github.io${base === '/' ? '' : base.replace(/\/$/, '')}`;

export const siteConfig: SiteConfig = { owner, repository, base, siteUrl };

/** Absolute URL of the single page this site serves. */
export const sitePageUrl = `${siteConfig.siteUrl.replace(/\/$/, '')}/`;
