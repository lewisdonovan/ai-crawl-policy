# Releasing

Releases are automated with semantic-release and npm trusted publishing (OIDC).
No npm token is stored in GitHub. Do these 3 steps once:

1. Reserve the name: sign in to npm as Lewis, create the `ai-crawl-policy`
   package (or publish a placeholder `0.0.1` from a local checkout with
   `npm publish --access public`). semantic-release owns the version from then on.
2. Add the trusted publisher: on npm, open `ai-crawl-policy` → Settings →
   Trusted Publisher → GitHub Actions: repository `lewisdonovan/ai-crawl-policy`,
   workflow `release.yml`, environment blank. No `NPM_TOKEN` secret is needed.
3. Merge the first conventional-commit PR to `main` (for example
   `feat: initial release`) and watch the Release workflow. It builds, tests,
   publishes to npm with provenance, and cuts a GitHub Release.

After that, `feat:` commits publish a minor release and `fix:` commits a patch.
