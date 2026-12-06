# Release versions

Spoiler Shield uses three numbers: `major.minor.patch`. Choose the change from the viewer's perspective, using [Semantic Versioning](https://semver.org/) as the standard.

| Change | Increment | Example |
| --- | --- | --- |
| Breaking change to supported behaviour, saved settings or compatibility | Major; reset minor and patch | `1.2.3` → `2.0.0` |
| New capability or compatible feature | Minor; reset patch | `1.2.3` → `1.3.0` |
| Bug fix, layout correction or security fix that preserves supported behaviour | Patch | `1.2.3` → `1.2.4` |
| Documentation, tests or development tooling only, with no change to the shipped extension | No release bump | `1.2.3` stays `1.2.3` |

For a release containing several changes, choose the highest applicable increment. Bump once for the planned release, not once per commit or review revision. Never change the contents of an already published version: ship another version instead.

`0.x.y` indicates initial development. We still distinguish features from fixes using the rules above. Moving to `1.0.0` is an explicit decision to call the supported behaviour stable; a small fix does not require it.

## Prepare the version in the release PR

1. Review all changes since the last released version. Record the selected increment and reason in the PR summary.
2. Run exactly one of these commands from the repository root:

   ```sh
   npm run release:version -- patch
   npm run release:version -- minor
   npm run release:version -- major
   ```

3. Review and commit the changes to `package.json`, `package-lock.json` and `manifest.json` together. The command updates the package version, both root lockfile versions and the extension version; dependency versions stay unchanged.
4. Run `npm run check:version`, the automated checks and the [release checklist](./release-checklist.md). Build and package commands also check that the version files match.
5. After approval and merge, build the release from that commit and upload the package using the checklist. The version command does not commit, tag, push or publish anything.

Do not edit the version files separately or use `npm version`, which does not update the extension manifest through this workflow. If another release lands before the PR, reconcile the version against the new release before merging.

Only plain three-part numeric versions are accepted. To meet [Chrome's manifest requirements](https://developer.chrome.com/docs/extensions/reference/manifest/version), each component must be at most 65535 and the version cannot be all zero. Prerelease suffixes and build metadata are not used in the extension version.

## Next release: 0.2.0

The previous version is `0.1.0`. Description protection added a new viewer capability in #7 / #8 without incrementing that version. The prepared `0.2.0` release includes that feature and the integrated Description layout fix from #9 / #10, so it needs a minor increment. A layout-only fix after publishing `0.2.0` would normally be `0.2.1`.
