# Spoiler Shield

A Chrome extension that hides comments and video descriptions on desktop YouTube Watch Pages by default, so you can watch sports replays and highlights without the result being given away.

Use **Show description** or **Show comments** to reveal each section independently. You can hide either section again. A reveal lasts only for the current video; another video, Back, a refresh or another tab starts hidden.

Description controls stay inside YouTube's description box. After revealing it, use YouTube's normal expansion controls and the **Hide description** button within that box.

Both sections stay hidden during navigation. A completed navigation to the same video retains its reveal.

- Domain language: [GLOSSARY.md](./GLOSSARY.md)
- Decisions: [docs/adr/](./docs/adr/)

## Development

Needs Node >= 22.22.2.

```sh
npm install && npx playwright install chromium
npm test            # unit tests
npm run test:e2e    # browser tests using local fixtures and live YouTube
npm run build       # then load dist/ unpacked in Chrome
npm run recon       # list YouTube's current comment elements after a layout change
npm run icons       # regenerate icons/
npm run package     # build and zip dist/ into spoiler-shield.zip
```

Releases use `major.minor.patch`: new features increment minor, compatible fixes increment patch, and breaking changes increment major. Run `npm run release:version -- patch` (or `minor` / `major`) to update all version files together. See the [release criteria](./docs/releases.md) and [release checklist](./docs/release-checklist.md).

Privacy: [docs/privacy.md](./docs/privacy.md)

## License

[MIT](./LICENSE). The agent skills in `.agents/skills/` come from [mattpocock/skills](https://github.com/mattpocock/skills) and are under that project's MIT license ([.agents/skills/LICENSE](./.agents/skills/LICENSE)).
