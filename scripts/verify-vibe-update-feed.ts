// oxlint-disable effecttsgo/node-builtin-import, effecttsgo/global-console -- standalone preflight script with no Effect runtime: reads files and prints check results
/**
 * Static checks that Vibe Code update feeds point at chrislaughlin/t3code
 * and that product identity is rebranded. Run before publishing a release.
 *
 *   node --experimental-strip-types scripts/verify-vibe-update-feed.ts
 */
import * as NodeFS from "node:fs";
import * as NodePath from "node:path";
import * as NodeURL from "node:url";

const root = NodePath.resolve(NodePath.dirname(NodeURL.fileURLToPath(import.meta.url)), "..");
const read = (relative: string) => NodeFS.readFileSync(NodePath.join(root, relative), "utf8");

const checks: Array<{ name: string; ok: boolean; detail?: string }> = [];

const cliRelease = read("packages/shared/src/cliRelease.ts");
checks.push({
  name: "CLI_RELEASE_REPOSITORY",
  ok:
    cliRelease.includes('CLI_RELEASE_REPOSITORY = "chrislaughlin/t3code"') &&
    !cliRelease.includes('CLI_RELEASE_REPOSITORY = "pingdotgg/t3code"'),
});

const desktopEnv = read("apps/desktop/src/app/DesktopEnvironment.ts");
checks.push({
  name: "desktop APP_BASE_NAME",
  ok: desktopEnv.includes('APP_BASE_NAME = "Vibe Code"'),
});
checks.push({
  name: "desktop appUserModelId",
  ok: desktopEnv.includes("com.vibecode.app"),
});

const branding = read("apps/web/src/branding.ts");
checks.push({
  name: "web APP_BASE_NAME",
  ok: branding.includes('"Vibe Code"'),
});
checks.push({
  name: "download URL",
  ok: branding.includes("https://github.com/chrislaughlin/t3code/releases"),
});

const artifact = read("scripts/build-desktop-artifact.ts");
checks.push({
  name: "DESKTOP_APP_ID",
  ok: artifact.includes('DESKTOP_APP_ID = "com.vibecode.app"'),
});
checks.push({
  name: "update repository env support",
  ok: artifact.includes("T3CODE_DESKTOP_UPDATE_REPOSITORY"),
});

const protocol = read("apps/desktop/src/electron/ElectronProtocol.ts");
checks.push({
  name: "desktop URL schemes",
  ok:
    protocol.includes('DESKTOP_PRODUCTION_SCHEME = "vibecode"') &&
    protocol.includes('DESKTOP_DEVELOPMENT_SCHEME = "vibecode-dev"'),
});

const releaseDesktop = read(".github/workflows/release-desktop.yml");
checks.push({
  name: "CI update repository env",
  ok: releaseDesktop.includes("T3CODE_DESKTOP_UPDATE_REPOSITORY: chrislaughlin/t3code"),
});

const release = read(".github/workflows/release.yml");
checks.push({
  name: "release workflow repo gate",
  ok: release.includes("github.repository == 'chrislaughlin/t3code'"),
});

const boot = read("apps/server/src/cloud/bootService.ts");
checks.push({
  name: "boot service label",
  ok: boot.includes('BOOT_SERVICE_LAUNCHD_LABEL = "com.vibecode.app.service"'),
});

const webCloud = read("apps/web/src/cloud/publicConfig.ts");
checks.push({
  name: "web cloud auth disabled",
  ok: /export function hasCloudPublicConfig\(\): boolean \{\s*return false;/m.test(webCloud),
});

const serverCloud = read("apps/server/src/cloud/publicConfig.ts");
checks.push({
  name: "server cloud auth disabled",
  ok: serverCloud.includes("export const hasCloudPublicConfig = false"),
});

const analytics = read("apps/server/src/telemetry/AnalyticsService.ts");
checks.push({
  name: "telemetry forced off",
  ok:
    analytics.includes("telemetryEnabled = Effect.succeed(false)") &&
    !analytics.includes("ingest.t3.codes"),
});

const manifest = read("apps/server/src/provider/ModelManifest.ts");
checks.push({
  name: "model manifest local-only",
  ok: /MODEL_MANIFEST_URL:\s*string\s*\|\s*null\s*=\s*null/.test(manifest),
});

const iconMaster = NodePath.join(root, "assets/prod/vibe-code-icon-master.png");
checks.push({
  name: "Vibe icon master",
  ok: NodeFS.existsSync(iconMaster),
  detail: iconMaster,
});

let failed = 0;
for (const check of checks) {
  const mark = check.ok ? "ok" : "FAIL";
  if (!check.ok) failed += 1;
  console.log(`${mark}\t${check.name}${check.detail ? `\t${check.detail}` : ""}`);
}

if (failed > 0) {
  console.error(`\n${failed} check(s) failed`);
  process.exit(1);
}

console.log(
  `\n${checks.length} checks passed — update feed wiring looks ready for a fork release.`,
);
