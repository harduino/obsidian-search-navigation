# Release checklist

1. Check the ID and name against the current directory. Align `manifest.json`, `package.json`, `package-lock.json`, `versions.json`, the changelog and release notes. Use a new `x.y.z` without a `v` prefix.
2. Run `npm ci` and `RELEASE_TAG=1.0.0 npm run check` with the intended version. Test the ZIP in an isolated vault using `CONTRIBUTING.md`.
3. After owner approval, push `main` to `harduino/obsidian-search-navigation`. Check CI. Tag the tested commit and push the exact tag. Run **Release draft** manually against that tag. It creates a draft only.
4. Download the draft assets to a fresh directory. Run `sha256sum -c SHA256SUMS`, compare the bundle with the local build and inspect the ZIP. Confirm the public repository exposes the source, license, README and manifest. Publish only with owner approval. Verify anonymous downloads. Never replace published assets.
5. For the first release, the owner signs into the [Community dashboard](https://community.obsidian.md/), connects GitHub, reviews the policies and submits the repository. Follow [current instructions](https://docs.obsidian.md/plugins/releasing/submit-plugin). Address review feedback in a new release if needed. Record the review and listing separately from GitHub publication.
