# Vide Code fork notes

This repository is an **unofficial fork** of [T3 Code](https://github.com/pingdotgg/t3code).
It is not affiliated with or endorsed by T3 Tools, Inc. Source code remains MIT-licensed;
T3 trademarks and branding are not used here.

Product name: **Vide Code**  
Release / update feed: [chrislaughlin/t3code releases](https://github.com/chrislaughlin/t3code/releases)  
App id: `com.videcode.app`  
CLI: `vide` (legacy `t3` bin alias kept for scripts)

## Local-only (no cloud account / no T3 phone-home)

Vide Code hard-disables:

- Clerk / T3 Connect sign-in (`hasCloudPublicConfig` always false)
- Product telemetry (`ingest.t3.codes`)
- Remote model-manifest fetch from upstream GitHub
- Baked Clerk / relay build defines

Local **environment pairing** (`/api/auth/session`, pairing links) remains — that is how the desktop/web client authenticates to _your_ server, not a cloud account.

Provider CLI logins (Claude, Codex, …) are unchanged; those are the agents’ own accounts.

## Remotes

```bash
git remote -v
# origin    https://github.com/chrislaughlin/t3code.git
# upstream  https://github.com/pingdotgg/t3code.git   # add if missing
```

```bash
git remote add upstream https://github.com/pingdotgg/t3code.git
```

## Syncing upstream

Prefer **merging** (or rebasing a sync branch) for anything that touches:

- `packages/contracts/**`
- `apps/server/**/persistence/**` and SQLite migrations
- `apps/desktop/src/updates/**`, `apps/server/src/cloud/selfUpdate.ts`, launcher protocol

Cherry-pick isolated UI / provider / orchestration commits only on top of a recently synced base.

After each sync:

```bash
vp run check:changed
# then smoke a packaged desktop build and a self-update trial
```

Version Vide Code ahead of or namespaced from upstream (for example `0.1.14-vide.1`) so
`electron-updater` never confuses feeds.

## Releases

Desktop and CLI archives publish from this fork’s GitHub Releases. CI sets
`T3CODE_DESKTOP_UPDATE_REPOSITORY=chrislaughlin/t3code`. CLI download defaults live in
`packages/shared/src/cliRelease.ts` (`CLI_RELEASE_REPOSITORY`).

Signing secrets (Apple, Azure Trusted Signing, etc.) must be configured on
**this** repository; upstream secrets do not apply.

### Preflight (no release required)

```bash
node --experimental-strip-types scripts/verify-vide-update-feed.ts
```

### End-to-end smoke after a release

1. Install build A (older Vide Code version).
2. Publish build B to GitHub Releases with matching CLI archives + `SHA256SUMS`.
3. From A, run sidebar **Update** / Check for Updates and confirm B installs and the
   bundled server matches B (not an upstream T3 archive).
