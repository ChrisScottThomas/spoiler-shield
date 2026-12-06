# Release checklist

Run before every release, with `dist/` loaded unpacked in Chrome (`chrome://extensions` → Developer mode → Load unpacked).

## Version

- [ ] Choose major, minor or patch from [the release criteria](./releases.md), considering all changes since the last published version
- [ ] Record the chosen increment and reason in the PR; use `npm run release:version -- <major|minor|patch>` once for the planned release
- [ ] Commit the package, lockfile and manifest version updates together; `npm run check:version` passes
- [ ] Confirm the prepared version is newer than the published extension and is still correct against the latest base branch before merging

## Automated
- [ ] `npm run typecheck && npm test` passes
- [ ] `npm run test:e2e` passes
- [ ] `npm run recon`: UNCOVERED is empty (or contains no comment text)

## Manual (watch for even a split second of comment or description text)
- [ ] Default, theatre and full-screen modes: comments Hidden, Placeholder shown
- [ ] Description preview, expanded content and description side panel: Hidden until Show description
- [ ] Description uses one full-width native box: Placeholder inside while Hidden, Hide description inside after Reveal, with native expansion and links working
- [ ] Keyboard Show/Hide description keeps visible focus and does not activate YouTube's expansion controls
- [ ] Show/Hide description and Show/Hide comments affect only their own section
- [ ] After revealing a description: next video, Back, refresh and another tab all start Hidden
- [ ] Description stays Hidden while YouTube replaces its content or navigates; a completed same-video navigation retains its Reveal
- [ ] Signed in to a Google account: comments Hidden, Placeholder shown
- [ ] Narrow window (the e2e test uses 600px): no comment teaser visible
- [ ] Comments side panel (narrow window → open comments): Hidden until Reveal
- [ ] Dark theme and light theme: Placeholder looks native and neutral
- [ ] Playlist autoplay into the next video after a Reveal: comments Hidden again
- [ ] A link to a specific comment (`&lc=`): highlighted comment Hidden
- [ ] `chrome://extensions` shows no errors for Spoiler Shield

## Store listing
- [ ] Single purpose: "Hides YouTube comments and descriptions by default so sports replays and highlights aren't spoiled"
- [ ] `storage` permission justification: "remembers that the one-time explanation was seen"
- [ ] Host access justification: "runs only on www.youtube.com to hide comments and descriptions"
- [ ] Data usage certification: "collects no user data"
- [ ] Privacy policy URL: https://github.com/ChrisScottThomas/spoiler-shield/blob/main/docs/privacy.md

## Package
- [ ] Confirm the version in `dist/manifest.json` matches the approved release version; do not bump it again during packaging
- [ ] `npm run package` → upload `spoiler-shield.zip`
