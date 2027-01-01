/**
 * # Cocoon/Test/DropFileData.test.ts: tree drop-file reply revival gate.
 *
 * @module Test/DropFileData
 *
 * ## Contract
 *
 * - `DecodeDropFileData revives base64 JSON into a VSBuffer`: `{ buffer:
 *   base64 }`, a bare base64 string and a byte array all produce an instance
 *   of the supplied `VSBuffer` class with the original bytes; `null` passes
 *   through.
 * - `CreateRelay converts $tree:resolveDropFileData to a VSBuffer`: with
 *   `node:http2` mocked, an explicit Mountain route fixture, and
 *   `_VSCODE_FILE_ROOT` pointing at the Rest fixture, the Relay hook returns
 *   an instance of the fixture's `VSBuffer` whose `.buffer` holds the decoded
 *   bytes.
 * - `MUST` restore `process.env` and `globalThis._VSCODE_FILE_ROOT` after every
 *   test.
 *
 * ## Limits
 *
 * - Uses the fixture `vs/base/common/buffer.js`, not the compiled workbench
 *   module; no live Mountain gRPC server is contacted.
 */

import path from "node:path";

import { fileURLToPath, pathToFileURL } from "node:url";

import { afterEach, describe, expect, it, vi } from "vitest";

import { CreateReplyRoute } from "../Source/Protocol/Reply/Interface/ReplyRoute.js";

const Here = path.dirname(fileURLToPath(import.meta.url));

const FixtureRoot = path.resolve(Here, "Fixtures/Rest");

const OriginalRoot = (globalThis as any)._VSCODE_FILE_ROOT;

/** Explicit Mountain route fixture for the Relay drop-file codec test. */
const MountainRoute = CreateReplyRoute({
	Deferred: false,

	MountainForward: true,

	MountainReply: "RelayResult",

	Owner: "Mountain",

	RawRelay: false,

	Reason: "test: explicit Mountain route for Relay transport",

	Register: false,

	StockReply: "None",
});

const Saved = new Map<string, string | undefined>();

function SetEnv(Key: string, Value: string | undefined): void {
	if (!Saved.has(Key)) Saved.set(Key, process.env[Key]);
}
