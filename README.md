# skill-evidence-trail

`skill-evidence-trail` turns a local agent skill run into a compact evidence
packet for PRs, handoffs, and release notes. It reads JSON fixtures, normalizes
claims and command results, and writes Markdown or JSON without calling a model
or touching external services.

## Quickstart

```bash
npm install
npm run smoke
node src/cli.js fixtures/run-events.json --artifacts fixtures/artifacts.json --format markdown
```

Before a release, run `npm run release:check` to execute the full test, syntax,
build, smoke, and package checks. This is a local validation gate only; it does
not publish anything. For package validation alone, `npm run package:check`
inspects the generated tarball and exercises the CLI help directly from the
unpacked artifact.

## Input

Run events may be an array or an object with an `events` array. For an
array-form run, the identifier is always `unknown-run`: JSON arrays cannot
encode a named `runId` property. Use the object form `{ "runId": "...",
"events": [...] }` to provide an identifier. Missing or empty identifiers use
the same deterministic fallback. Supported event types are:

- `input`: user request or source artifact.
- `claim`: something the agent says is true.
- `command`: verification command with `status`, `exitCode`, and optional output. These fields are assertions supplied in the input; the tool does not run the command or independently verify its result.
- `artifact`: generated file or URL evidence.
- `risk`: unresolved limitation or privacy concern.
- `verdict`: final `ship`, `incubate`, or `blocked` classification.

Run inputs that are not arrays or objects with an `events` array are rejected
with `Run input must be an array or an object with an events array.` This
includes `null`, primitive values, and objects with missing or non-array
events properties.

Every `verdict` event must include one of those three classifications. Missing
or unsupported classifications stop normalization and the CLI reports the
zero-based event index so the invalid event can be corrected.

Every `command` event must identify the check with a non-empty `command` or
stable `id`, record `status` as exactly `pass` or `fail`, and record `exitCode`
as an integer. A passing command requires exit code `0`; a failing command
requires a nonzero exit code. Blank, missing, or inconsistent evidence stops
normalization with the zero-based event index, so a `ship` verdict cannot
present anonymous or incomplete command evidence as warning-free.

Artifact manifests are optional JSON arrays or `{ "artifacts": [...] }` objects.
Markdown output collapses embedded line breaks in event values so they cannot create
headings or list entries, escapes inline Markdown punctuation, and uses a code-span
delimiter long enough to preserve commands containing backticks.
Each array element must be a non-null JSON object. An artifact may identify its
location with `path` or `url` and may describe it with `description` or
`summary`; for example, `{ "path": "reports/evidence.md", "description":
"Rendered evidence packet" }`.

## Package entry points

The published package supports importing the library from its package root:

```js
import { normalizeRun } from "skill-evidence-trail";
```

The CLI is executable-only: install the package and invoke the `skill-evidence-trail`
binary (or run `node src/cli.js` from a checkout). The CLI is not an importable
package subpath. `npm run package:check` verifies the library import and executable
from the packed tarball.

## CLI

```bash
skill-evidence-trail run.json --artifacts artifacts.json --format markdown --out evidence.md
skill-evidence-trail run.json --format json
```

Each option may be specified at most once. Repeating `--format`, `--artifacts`,
or `--out` is a usage error; the CLI rejects the command before reading the run
or artifact inputs and before writing output.

An `--out` path must be distinct from both the run input and the optional
artifact input. Equivalent relative and absolute paths are rejected before any
file is written, so the CLI never overwrites either source file. The same
guard covers paths that reach either input through a symlink or hard link and
paths that differ only in letter case, so a case-insensitive filesystem
(macOS defaults, Windows) cannot alias `--out` onto an input either. The
rejection happens before the run or artifact inputs are read.

## Safety

The CLI is read-only except for an explicit, non-input `--out` path. It does not
inspect agent memory, call connector APIs, upload artifacts, or infer a
successful verdict without local events.

## Limitations

- Input validation is intentionally conservative and schema-light, with strict
  validation of verdict classifications and command completion evidence.
- Markdown reports are concise by design.
- The tool does not verify that an artifact path still exists unless it appears
  in the provided fixture data.
