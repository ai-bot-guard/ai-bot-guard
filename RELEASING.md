# Releasing

Releases are published by GitHub Actions with [npm provenance](https://docs.npmjs.com/generating-provenance-statements), so every version on npm is traceably built from a tagged commit.

## One-time setup

1. On npmjs.com, open the package → **Settings → Trusted publishing** and add this repository with workflow `release.yml` and environment `npm`. (Alternatively, add an `NPM_TOKEN` repository secret; the workflow uses it when present.)
2. In GitHub → **Settings → Environments**, create an environment named `npm`. Optionally require a reviewer.

## Cutting a release

1. Make sure `main` is green.
2. Update `CHANGELOG.md`: move items from **Unreleased** to a new version heading.
3. Bump the version without tagging, commit, then tag:

   ```sh
   npm version 0.2.0 --no-git-tag-version
   git commit -am "Release 0.2.0"
   git tag v0.2.0
   git push && git push --tags
   ```

4. The **Release** workflow checks that the tag matches `package.json`, runs the full check suite, publishes to npm and creates a GitHub release with generated notes.

## Versioning

[Semantic versioning](https://semver.org). Before 1.0, minor versions (0.x.0) may contain breaking changes, which are always called out in the changelog. Changes to the **default** rules (what gets blocked when no options are passed) count as breaking.
