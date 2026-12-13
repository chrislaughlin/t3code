<p align="center">
  <a href="https://github.com/chrislaughlin/t3code">
    <img src="./assets/prod/t3-black-web-icon-192x192.png" width="80" height="80" alt="Vibe Code logo" />
  </a>
</p>

<h1 align="center">Vibe Code</h1>

<p align="center">An unofficial fork of T3 Code for a customized agent orchestrator.</p>

<p align="center">
  <a href="https://github.com/chrislaughlin/t3code/releases"><strong>Download</strong></a> ·
  <a href="./FORK.md">Fork notes</a> ·
  <a href="./docs/README.md">Docs</a>
</p>

**Vibe Code is unofficial and not affiliated with or endorsed by T3 Tools, Inc.** It is derived from the MIT-licensed [T3 Code](https://github.com/pingdotgg/t3code) source. See [TRADEMARK.md](./TRADEMARK.md) for upstream trademark policy and [FORK.md](./FORK.md) for how this fork handles branding, update feeds, and upstream sync.

Vibe Code runs coding agents on your machine and gives them one interface. It works with Claude Code, Codex, OpenCode, Grok Build, Antigravity, Kiro, Pi, Muse Code, fx, and any [ACP](./docs/user/providers-acp.md) agent installed on the host.

## What you get

- **Your subscriptions.** Vibe Code does not resell tokens. It drives agents you are already signed in to.
- **Desktop and web.** One server; clients share the same threads.
- **Owned updates.** Desktop and CLI releases publish from [this repository](https://github.com/chrislaughlin/t3code/releases), not from upstream T3 feeds.
- **Git built in.** Threads can use worktrees; review diffs, commit, push, and open PRs.
- **Open.** Source remains MIT. Branding here is Vibe Code’s own.

## Install

### Desktop app

[Download Vibe Code](https://github.com/chrislaughlin/t3code/releases) for macOS, Windows, or Linux from this fork’s GitHub Releases.

If you haven't added the Extras bucket, run `scoop bucket add extras` before installing with Scoop.

### Command line

After a release publishes CLI archives, install or update with the `vibe` binary from that release (a `t3` alias is also registered for script compatibility). For development from source, see [docs/operations/00_development.md](./docs/operations/00_development.md).

### Sign in to an agent

Vibe Code needs one agent that is installed and signed in on the server machine. For example, install [Claude Code](https://claude.com/product/claude-code) and run `claude auth login`, or install [Codex CLI](https://developers.openai.com/codex/cli) and run `codex login`.

[Provider setup](./docs/user/install.md#providers) has steps for each agent.

## Documentation

- [Fork / update / upstream sync](./FORK.md)
- [Install and first run](./docs/user/install.md) (upstream-oriented; prefer this fork’s release URLs)
- [Updating](./docs/user/updating.md)
- [Architecture overview](./docs/internals/01_architecture.md)

## License

The source code in this repository is licensed under the [MIT License](./LICENSE).

Upstream trademarks (T3 Code, T3 Connect, T3 Tools, logos, and trade dress) remain the property of T3 Tools, Inc. This project does not claim those marks.
