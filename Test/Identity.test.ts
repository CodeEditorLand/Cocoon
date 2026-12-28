/**
 * # Cocoon/Test/Identity.test.ts: shared identity adoption gates.
 *
 * @module Test/Identity
 *
 * ## Contract
 *
 * - `NewWebviewHandle returns fresh UUID v4 handles`: each call matches the
 *   lowercase hyphenated UUID v4 spelling minted by the shared Common
 *   `MintUUID` owner.
 * - `PipePath default id is a UUID v4`: the default socket/pipe id carries the
 *   same UUID v4 spelling.
 *
 * ## Limits
 *
 * - Only id shape and uniqueness are asserted; no socket is opened.
 */

import os from "node:os";

import path from "node:path";

import { describe, expect, it } from "vitest";

import { MintUUID } from "@codeeditorland/common/Target/Function/Identity.js";

import NewWebviewHandle from "../Source/Protocol/Reverse/Webview/Function/NewWebviewHandle.js";

import { PipePath } from "../Source/Protocol/Socket.js";

const UUID_V4 =
	/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe("Cocoon shared identity adoption", () => {
	it("NewWebviewHandle returns fresh UUID v4 handles", () => {
		const First = NewWebviewHandle();

		const Second = NewWebviewHandle();

		expect(First).toMatch(UUID_V4);

		expect(Second).toMatch(UUID_V4);

		expect(Second).not.toBe(First);

		expect(MintUUID()).toMatch(UUID_V4);
	});

	it("PipePath default id is a UUID v4", () => {
		const Base = path.basename(PipePath("linux"), ".sock");

		const ID = Base.replace(/^land-exthost-/, "");

		expect(ID).toMatch(UUID_V4);

		expect(PipePath("win32", ID)).toBe(
			`\\\\.\\pipe\\land-exthost-${ID}`,
		);

		expect(PipePath("darwin", ID)).toBe(
			path.join(os.tmpdir(), `land-exthost-${ID}.sock`),
		);
	});
});
