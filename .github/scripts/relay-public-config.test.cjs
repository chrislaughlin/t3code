const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const { mkdtempSync, readFileSync, rmSync, writeFileSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join } = require("node:path");
const { test } = require("node:test");

const workflow = readFileSync(join(__dirname, "../workflows/release.yml"), "utf8");
const step = workflow.match(
  /- id: public_config\n        name: Resolve production relay public config\n[\s\S]*?        run: \|\n((?:          .*\n|\n)+)/,
);
assert.ok(step, "Could not find the relay public config workflow step");
const script = step[1].replace(/^          /gm, "");

function runStep({
  envExample,
  clerkPublishableKey = "",
  clerkJwtTemplate = "",
  clerkCliOAuthClientId = "",
  relayDomain = "",
  relayApiZoneName = "",
  isPreview = "false",
}) {
  const root = mkdtempSync(join(tmpdir(), "t3-relay-public-config-test-"));
  try {
    writeFileSync(join(root, ".env.example"), envExample, "utf8");
    const githubOutput = join(root, "github-output");
    const result = spawnSync("bash", ["-c", script], {
      encoding: "utf8",
      cwd: root,
      env: {
        PATH: process.env.PATH,
        GITHUB_OUTPUT: githubOutput,
        CLERK_PUBLISHABLE_KEY: clerkPublishableKey,
        CLERK_JWT_TEMPLATE: clerkJwtTemplate,
        CLERK_CLI_OAUTH_CLIENT_ID: clerkCliOAuthClientId,
        RELAY_DOMAIN: relayDomain,
        RELAY_API_ZONE_NAME: relayApiZoneName,
        GITHUB_EVENT_NAME: isPreview === "true" ? "workflow_dispatch" : "push",
        DISPATCH_CHANNEL: isPreview === "true" ? "preview" : "",
        TRACING_PRESENT: "",
      },
    });
    assert.ifError(result.error);
    return {
      ...result,
      outputs: readFileSync(githubOutput, "utf8"),
    };
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

test("uses CI defaults when root .env.example keys are commented out", () => {
  const result = runStep({
    envExample: [
      "# T3CODE_CLERK_PUBLISHABLE_KEY=",
      "# T3CODE_CLERK_JWT_TEMPLATE=",
      "# T3CODE_CLERK_CLI_OAUTH_CLIENT_ID=",
      "# T3CODE_RELAY_URL=",
      "",
    ].join("\n"),
  });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.outputs, /clerk_publishable_key=pk_test_Y2kuc2V0LnRlc3Q\$/);
  assert.match(result.outputs, /clerk_jwt_template=t3-relay/);
  assert.match(result.outputs, /clerk_cli_oauth_client_id=oauth_ci_placeholder/);
  assert.match(result.outputs, /relay_url=https:\/\/relay\.example\.test/);
  assert.match(result.outputs, /has_tracing=false/);
});

test("reads uncommented .env.example values when production vars are unset", () => {
  const result = runStep({
    envExample: [
      "T3CODE_CLERK_PUBLISHABLE_KEY=pk_from_example",
      "T3CODE_CLERK_JWT_TEMPLATE=template_from_example",
      "T3CODE_CLERK_CLI_OAUTH_CLIENT_ID=oauth_from_example",
      "T3CODE_RELAY_URL=https://relay.from.example.test",
      "",
    ].join("\n"),
  });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.outputs, /clerk_publishable_key=pk_from_example/);
  assert.match(result.outputs, /relay_url=https:\/\/relay\.from\.example\.test/);
});
