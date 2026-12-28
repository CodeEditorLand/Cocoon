/**
 * # Cocoon/Test/TerminalProfileRelay.test.ts: terminal profile provider registration mapping.
 *
 * ## Contract
 *
 * - Ext-host `MainThreadTerminalService.$registerProfileProvider(id,
 *   extensionIdentifier)` maps to Mountain's `Terminal.RegisterProfileProvider`
 *   wire with `{ providerId, extensionId }`.
 * - `$unregisterProfileProvider(id)` maps to
 *   `Terminal.UnregisterProfileProvider` with `{ providerId }`.
 */

import { describe, expect, it } from "vitest";

const Relay = await import("../Source/Protocol/Relay.js");

describe("terminal profile provider relay mapping", () => {
	it("maps registration to Mountain's named provider shape", () => {
		expect(
			Relay.RelayMethod(
				"MainThreadTerminalServiceShape",

				"$registerProfileProvider",
			),
		).toBe("Terminal.RegisterProfileProvider");

		expect(
			Relay.RelayParameters("$registerProfileProvider", [
				"extension.js-debug.debugTerminal",

				"ms-vscode.js-debug",
			]),
		).toEqual({
			extensionId: "ms-vscode.js-debug",
			providerId: "extension.js-debug.debugTerminal",
		});
	});

	it("maps unregistration to Mountain's provider id shape", () => {
		expect(
			Relay.RelayMethod(
				"MainThreadTerminalServiceShape",

				"$unregisterProfileProvider",
			),
		).toBe("Terminal.UnregisterProfileProvider");

		expect(
			Relay.RelayParameters("$unregisterProfileProvider", [
				"extension.js-debug.debugTerminal",
			]),
		).toEqual({ providerId: "extension.js-debug.debugTerminal" });
	});
});
