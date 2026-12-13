#!/usr/bin/env bash
# Bump packaging/homebrew cask version + sha256 from a published GitHub Release.
set -euo pipefail

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"
repo="${GITHUB_REPOSITORY:-chrislaughlin/t3code}"
tag="${RELEASE_TAG:?RELEASE_TAG is required}"
version="${tag#v}"

if [[ "$tag" =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
  cask_file="$repo_root/packaging/homebrew/Casks/vibe-code.rb"
  channel=stable
elif [[ "$tag" =~ ^v[0-9]+\.[0-9]+\.[0-9]+-nightly\.[0-9]{8}\.[0-9]+$ ]]; then
  cask_file="$repo_root/packaging/homebrew/Casks/vibe-code@nightly.rb"
  channel=nightly
else
  echo "Release $tag is not a stable or nightly desktop tag; skipping Homebrew cask update."
  exit 0
fi

release_json="$(gh api "repos/$repo/releases/tags/$tag")"

digest_for() {
  local name="$1"
  local digest
  digest="$(jq -er --arg name "$name" '
    [.assets[] | select(.name == $name) | .digest] | select(length == 1) | .[0]
  ' <<<"$release_json")" || {
    echo "Release $tag is missing asset $name (or its digest)." >&2
    exit 1
  }
  digest="${digest#sha256:}"
  if [[ ! "$digest" =~ ^[0-9a-f]{64}$ ]]; then
    echo "Release $tag has a non-sha256 digest for $name: $digest" >&2
    exit 1
  fi
  printf '%s\n' "$digest"
}

declare -A digests
digests[arm]="$(digest_for "T3-Code-${version}-arm64.dmg")"
digests[intel]="$(digest_for "T3-Code-${version}-x64.dmg")"
if [[ "$channel" == "nightly" ]]; then
  digests[arm64_linux]="$(digest_for "Vibe-Code-Nightly-arm64.AppImage")"
  digests[x86_64_linux]="$(digest_for "Vibe-Code-Nightly-x64.AppImage")"
else
  digests[arm64_linux]="$(digest_for "Vibe-Code-arm64.AppImage")"
  digests[x86_64_linux]="$(digest_for "Vibe-Code-x64.AppImage")"
fi

tmp="$(mktemp)"
trap 'rm -f -- "$tmp"' EXIT

awk -v version="$version" \
  -v arm="${digests[arm]}" \
  -v intel="${digests[intel]}" \
  -v arm64_linux="${digests[arm64_linux]}" \
  -v x86_64_linux="${digests[x86_64_linux]}" '
  BEGIN { updated_version=0; updated_sha=0 }
  /^  version "/ {
    print "  version \"" version "\""
    updated_version=1
    next
  }
  /^  sha256 / {
    print "  sha256 arm:          \"" arm "\","
    print "         intel:        \"" intel "\","
    print "         arm64_linux:  \"" arm64_linux "\","
    print "         x86_64_linux: \"" x86_64_linux "\""
    updated_sha=1
    # Skip continuation lines of the previous sha256 block.
    while (getline > 0) {
      if ($0 ~ /^[[:space:]]*(arm|intel|arm64_linux|x86_64_linux):/) continue
      if ($0 ~ /^[[:space:]]*$/) { print; break }
      print
      break
    }
    next
  }
  { print }
  END {
    if (!updated_version) {
      print "update-cask.sh: failed to rewrite version in cask" > "/dev/stderr"
      exit 1
    }
    if (!updated_sha) {
      print "update-cask.sh: failed to rewrite sha256 in cask" > "/dev/stderr"
      exit 1
    }
  }
' "$cask_file" > "$tmp"

mv "$tmp" "$cask_file"
trap - EXIT

echo "Updated $(basename "$cask_file") to $version"
echo "  arm (dmg)         ${digests[arm]}"
echo "  intel (dmg)       ${digests[intel]}"
echo "  arm64_linux       ${digests[arm64_linux]}"
echo "  x86_64_linux      ${digests[x86_64_linux]}"
