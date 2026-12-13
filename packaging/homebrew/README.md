# Vibe Code Homebrew tap

Personal tap for installing the Vibe Code desktop app from
[chrislaughlin/t3code](https://github.com/chrislaughlin/t3code) GitHub Releases.

## Install

One-time tap (expects the published tap repo `chrislaughlin/homebrew-vibe-code`):

```bash
brew tap chrislaughlin/vibe-code
brew install --cask vibe-code
```

Nightly:

```bash
brew install --cask vibe-code@nightly
```

Upgrade (brew is the update path; these casks intentionally omit `auto_updates`):

```bash
brew update
brew upgrade --cask vibe-code
# or: brew upgrade --cask vibe-code@nightly
```

Uninstall:

```bash
brew uninstall --cask vibe-code
# optional: brew untap chrislaughlin/vibe-code
```

### Local checkout (without the tap repo)

```bash
brew install --cask ./packaging/homebrew/Casks/vibe-code.rb
```

That path is fine for a smoke test. Prefer the tap for normal upgrades.

## One-time GitHub setup

1. Create a public repo named **`homebrew-vibe-code`** under your user (empty is fine).
   Homebrew short-tap form `chrislaughlin/vibe-code` maps to that repo name.

### Recommended: deploy key (no PAT)

Generate an ed25519 key for CI (keep the private key out of git):

```bash
ssh-keygen -t ed25519 -f ./homebrew-tap -N "" -C "github-actions publish_homebrew"
```

Add the **public** key on `homebrew-vibe-code` as a deploy key with **Allow write access**.

Store the **private** key on `chrislaughlin/t3code` as repo secret **`HOMEBREW_TAP_SSH_KEY`**:

```bash
gh secret set HOMEBREW_TAP_SSH_KEY -R chrislaughlin/t3code < ./homebrew-tap
rm -f ./homebrew-tap ./homebrew-tap.pub
```

Optional repo variable **`HOMEBREW_TAP_REPO`** (default `chrislaughlin/homebrew-vibe-code`).

### Fallback: PAT

If deploy keys are not an option, create a fine-scoped PAT with **Contents: Read and write** on
`homebrew-vibe-code` and add repo secret **`HOMEBREW_TAP_TOKEN`** on `chrislaughlin/t3code`.
`publish-tap.sh` prefers `HOMEBREW_TAP_SSH_KEY` when both are set.

## How releases update the tap

1. `.github/workflows/release.yml` publishes a GitHub Release with DMG / AppImage assets.
2. The `publish_homebrew` job runs `packaging/homebrew/scripts/update-cask.sh` against that tag,
   commits the cask bump on `main`, and runs `publish-tap.sh`.
3. `publish-tap.sh` syncs `Casks/` into `chrislaughlin/homebrew-vibe-code` (creates the repo if
   the token can).

Until the first successful release + publish, cask versions are placeholders (`0.0.0`) and
will not install.

## Apple signing (Gatekeeper)

**Homebrew does not require an Apple Developer account.** It only downloads the DMG from
GitHub Releases and installs the `.app`.

**macOS Gatekeeper does.** Without Developer ID signing + notarization:

- First launch often fails with “Apple cannot check it for malicious software” or “is damaged”.
- Users can bypass once via right-click → Open, or `xattr -cr "/Applications/Vibe Code.app"`, but
  that is a bad install experience and breaks quiet upgrades.

For a normal `brew install` / `brew upgrade` flow on macOS you want:

| Secret / var                                              | Purpose                                     |
| --------------------------------------------------------- | ------------------------------------------- |
| `CSC_LINK` + `CSC_KEY_PASSWORD`                           | Developer ID Application `.p12` for signing |
| `APPLE_API_KEY` + `APPLE_API_KEY_ID` + `APPLE_API_ISSUER` | Notarization (App Store Connect API key)    |
| `APPLE_TEAM_ID` (variable)                                | Team id for signing                         |

Those are the same credentials the desktop release jobs already read. Linux AppImage installs do
not need Apple signing.
