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
 *
 * The test bodies, environment guard and route fixture live in
 * `Test/DropFileData/`; this module is the thin Vitest router that registers
 * them.
 */

import { afterEach, describe, it } from "vitest";

import CreateRelayTest from "./DropFileData/Function/CreateRelay.js";

import DecodeDropFileDataTest from "./DropFileData/Function/DecodeDropFileData.js";

import ResetEnvironment from "./DropFileData/Function/ResetEnvironment.js";

afterEach(ResetEnvironment);

describe("tree drop-file reply revival", () => {
	it(
		"DecodeDropFileData revives base64 JSON into a VSBuffer",

		DecodeDropFileDataTest,
	);

	it(
		"CreateRelay converts $tree:resolveDropFileData to a VSBuffer",

		CreateRelayTest,
	);
});
