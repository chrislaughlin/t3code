cask "vibe-code" do
  # Release assets use electron-builder arch tokens (x64 / arm64) on every platform.
  arch arm: "arm64", intel: "x64"

  version "0.0.0"
  sha256 arm:          "0000000000000000000000000000000000000000000000000000000000000000",
         intel:        "0000000000000000000000000000000000000000000000000000000000000000",
         arm64_linux:  "0000000000000000000000000000000000000000000000000000000000000000",
         x86_64_linux: "0000000000000000000000000000000000000000000000000000000000000000"

  name "Vibe Code"
  desc "Desktop app for coding agents (fork of T3 Code)"
  homepage "https://github.com/chrislaughlin/t3code"

  # Brew owns upgrades: omit auto_updates so `brew upgrade --cask vibe-code` picks up new releases.
  livecheck do
    url "https://github.com/chrislaughlin/t3code/releases/latest"
    strategy :github_latest
  end

  conflicts_with cask: "vibe-code@nightly"

  on_macos do
    url "https://github.com/chrislaughlin/t3code/releases/download/v#{version}/T3-Code-#{version}-#{arch}.dmg",
        verified: "github.com/chrislaughlin/t3code/"

    depends_on macos: ">= :ventura"

    app "Vibe Code.app"

    zap trash: [
      "~/Library/Application Support/com.apple.sharedfilelist/com.apple.LSSharedFileList.ApplicationRecentDocuments/com.vibecode.app.sfl*",
      "~/Library/Application Support/Vibe Code",
      "~/Library/Caches/com.vibecode.app",
      "~/Library/HTTPStorages/com.vibecode.app",
      "~/Library/Preferences/com.vibecode.app.plist",
      "~/Library/Saved Application State/com.vibecode.app.savedState",
      "~/.t3",
    ]
  end

  on_linux do
    url "https://github.com/chrislaughlin/t3code/releases/download/v#{version}/Vibe-Code-#{arch}.AppImage",
        verified: "github.com/chrislaughlin/t3code/"

    app_image "Vibe-Code-#{arch}.AppImage", target: "Vibe Code.AppImage"

    zap trash: [
      "~/.cache/t3code-updater",
      "~/.config/Vibe Code",
      "~/.config/t3code",
      "~/.config/t3code-v2",
      "~/.t3",
    ]
  end
end

