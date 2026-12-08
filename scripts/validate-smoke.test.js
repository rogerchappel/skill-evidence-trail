import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

const validateScript = new URL("./validate.sh", import.meta.url);

test("validation rejects a stale smoke artifact when smoke produces no output", async () => {
  const directory = await mkdtemp(join(tmpdir(), "skill-evidence-validate-"));
  const outputPath = join(directory, "smoke.md");
  const wrapper = join(directory, "bin");
  const npmPath = join(wrapper, "npm");
  await import("node:fs/promises").then(({ mkdir }) => mkdir(wrapper));
  await writeFile(outputPath, "stale artifact\n");
  await writeFile(npmPath, "#!/bin/sh\n[ \"$1\" = run ] && [ \"$2\" = smoke ] && exit 0\nexit 0\n");
  const original = await readFile(validateScript, "utf8");
  const isolatedScript = join(directory, "validate.sh");
  await writeFile(isolatedScript, original.replaceAll("/tmp/skill-evidence-trail-smoke.md", outputPath));
  const result = spawnSync("bash", [isolatedScript], {
    env: { ...process.env, PATH: `${wrapper}:${process.env.PATH}` },
    encoding: "utf8"
  });
  await rm(directory, { recursive: true, force: true });

  assert.notEqual(result.status, 0, "validation must fail instead of accepting the stale artifact");
});
