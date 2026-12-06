## Agent skills

### Issue tracker

Issues live in GitHub Issues on ChrisScottThomas/spoiler-shield, via the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

The five default triage roles, each label named after its role (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`). See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` at the root, ADRs in `docs/adr/`. See `docs/agents/domain.md`.

### Release versions

When changing the shipped extension or preparing a release PR, follow `docs/releases.md`: choose the increment, update all version files with the release command, and record the target version and reason in the PR. Documentation, tests and tooling alone need no release bump.
