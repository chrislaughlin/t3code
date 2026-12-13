#!/usr/bin/env bash
# Push packaging/homebrew/Casks into chrislaughlin/homebrew-vibe-code (or HOMEBREW_TAP_REPO).
set -euo pipefail

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"
tap_repo="${HOMEBREW_TAP_REPO:-chrislaughlin/homebrew-vibe-code}"
source_casks="$repo_root/packaging/homebrew/Casks"
ssh_key_material="${HOMEBREW_TAP_SSH_KEY:-}"
token="${HOMEBREW_TAP_TOKEN:-}"
if [[ -z "$token" ]]; then
  token="${GH_TOKEN:-}"
fi
if [[ -z "$token" ]]; then
  token="${GITHUB_TOKEN:-}"
fi

use_ssh=false
if [[ -n "$ssh_key_material" ]]; then
  use_ssh=true
elif [[ -z "$token" ]]; then
  echo "HOMEBREW_TAP_SSH_KEY or HOMEBREW_TAP_TOKEN (or GH_TOKEN) is required to publish the tap." >&2
  exit 1
fi

work="$(mktemp -d)"
trap 'rm -rf -- "$work"' EXIT

if [[ -n "$token" ]]; then
  export GH_TOKEN="$token"
fi

if [[ "$use_ssh" == true ]]; then
  ssh_dir="${work}/ssh"
  mkdir -p "$ssh_dir" && chmod 700 "$ssh_dir"
  key_file="${ssh_dir}/id_ed25519"
  printf '%s\n' "$ssh_key_material" >"$key_file"
  chmod 600 "$key_file"
  ssh_keyscan -t ed25519 github.com >>"${ssh_dir}/known_hosts" 2>/dev/null
  export GIT_SSH_COMMAND="ssh -i ${key_file} -o IdentitiesOnly=yes -o UserKnownHostsFile=${ssh_dir}/known_hosts"
  clone_url="git@github.com:${tap_repo}.git"
else
  clone_url="https://x-access-token:${token}@github.com/${tap_repo}.git"
fi

if [[ -n "${GH_TOKEN:-}" ]]; then
  if ! gh api "repos/${tap_repo}" >/dev/null 2>&1; then
    echo "Tap repo ${tap_repo} does not exist yet; creating a public repo."
    gh repo create "${tap_repo}" --public --description "Homebrew tap for Vibe Code"
  fi
elif [[ "$use_ssh" == true ]]; then
  if ! git ls-remote "${clone_url}" HEAD >/dev/null 2>&1; then
    echo "Tap repo ${tap_repo} is not reachable via deploy key; ensure the repo exists and the key has write access." >&2
    exit 1
  fi
fi

git clone --depth 1 "${clone_url}" "${work}/tap"
mkdir -p "${work}/tap/Casks"
rsync -a --delete "${source_casks}/" "${work}/tap/Casks/"

cat > "${work}/tap/README.md" <<'EOF'
# chrislaughlin/homebrew-vibe-code

```bash
brew tap chrislaughlin/vibe-code
brew install --cask vibe-code
```

Nightly: `brew install --cask vibe-code@nightly`

Upgrade: `brew upgrade --cask vibe-code`

Source and release automation live in [chrislaughlin/t3code](https://github.com/chrislaughlin/t3code).
EOF

if [[ -f "${repo_root}/LICENSE" ]]; then
  cp "${repo_root}/LICENSE" "${work}/tap/LICENSE"
fi

cd "${work}/tap"
git config user.name "github-actions[bot]"
git config user.email "41898282+github-actions[bot]@users.noreply.github.com"

if [[ -z "$(git status --porcelain)" ]]; then
  echo "Tap already up to date."
  exit 0
fi

git add Casks README.md
if [[ -f LICENSE ]]; then
  git add LICENSE
fi

repo_name="${GITHUB_REPOSITORY:-chrislaughlin/t3code}"
tag_name="${RELEASE_TAG:-bootstrap}"
git commit -m "chore(tap): sync casks from ${repo_name} ${tag_name}"
git push origin HEAD
echo "Published tap ${tap_repo}"