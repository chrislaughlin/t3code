cask "vibe-code@nightly" do
  arch arm: "arm64", intel: "x64"

  version "0.0.0-nightly.00000000.0"
  sha256 arm:          "0000000000000000000000000000000000000000000000000000000000000000",
         intel:        "0000000000000000000000000000000000000000000000000000000000000000",
         arm64_linux:  "0000000000000000000000000000000000000000000000000000000000000000",
         x86_64_linux: "0000000000000000000000000000000000000000000000000000000000000000"

  name "Vibe Code Nightly"
  desc "Nightly desktop build for coding agents (fork of T3 Code)"
  homepage "https://github.com/chrislaughlin/t3code"

  livecheck do
    url "https://github.com/chrislaughlin/t3code/releases"
    regex(/href=.*?T3-Code[._-]v?(\d+(?:\.\d+)+-nightly\.\d{8}\.\d+)[._-](?:arm64|x64)\.dmg/i)
  end

  conflicts_with cask: "vibe-code"

  on_macos do
    url "https://github.com/chrislaughlin/t3code/releases/download/v#{version}/T3-Code-#{version}-#{arch}.dmg",
        verified: "github.com/chrislaughlin/t3code/"

    depends_on macos: ">= :ventura"

    app "Vibe Code (Nightly).app"

    zap trash: [
      "~/Library/Application Support/com.apple.sharedfilelist/com.apple.LSSharedFileList.ApplicationRecentDocuments/com.vibecode.app.sfl*",
      "~/Library/Application Support/Vibe Code",
      "~/Library/Application Support/Vibe Code (Nightly)",
      "~/Library/Caches/com.vibecode.app",
      "~/Library/HTTPStorages/com.vibecode.app",
      "~/Library/Preferences/com.vibecode.app.plist",
      "~/Library/Saved Application State/com.vibecode.app.savedState",
      "~/.t3",
    ]
  end

  on_linux do
    url "https://github.com/chrislaughlin/t3code/releases/download/v#{version}/Vibe-Code-Nightly-#{arch}.AppImage",
        verified: "github.com/chrislaughlin/t3code/"

    app_image "Vibe-Code-Nightly-#{arch}.AppImage", target: "Vibe Code Nightly.AppImage"

    zap trash: [
      "~/.cache/t3code-updater",
      "~/.config/Vibe Code",
      "~/.config/Vibe Code (Nightly)",
      "~/.config/t3code",
      "~/.config/t3code-v2",
      "~/.t3",
    ]
  end
end
