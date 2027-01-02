/**
 * # Cocoon/Test/Relay/Function/RoutePolicy.ts: test body proving route policy lookups and dimension inference.
 *
 * @module Test/Relay/Function/RoutePolicy
 */

import { expect } from "vitest";

import PolicyByName from "../../../Source/Configuration/Route/Function/PolicyByName.js";

import PolicyFromEnv from "../../../Source/Configuration/Route/Function/PolicyFromEnv.js";

import PolicyOf from "../../../Source/Configuration/Route/Function/PolicyOf.js";

import RouteFromEnv from "../../../Source/Configuration/Route/Function/RouteFromEnv.js";

import SetEnvironment from "./SetEnvironment.js";

/**
 * Assert named route policy lookups and the dimension-inference fallbacks.
 *
 * The generated `RoutePolicies` name inventory is owned by Maintain Codegen
 * Route and checked exactly by `Test/RouteParity.test.ts`; this gate keeps the
 * lookup and inference behavior instead of restating the table.
 */
export default (): void => {
	expect(PolicyByName("R1")?.Transport).toBe("Disabled");

	expect(PolicyByName("R3")?.Transport).toBe("Loopback");

	expect(PolicyByName("R12")?.Transport).toBe("Remote");

	expect(PolicyByName("R12")?.TLS).toBe("Required");

	expect(PolicyByName("R24")?.Transport).toBe("Bridge");

	expect(PolicyByName("R24-RustParent")?.Transport).toBe("Loopback");

	expect(PolicyByName("Sidecar")?.Transport).toBe("Loopback");

	expect(PolicyByName("Remote")?.TLS).toBe("Required");

	expect(PolicyByName("MissingRoute")).toBeUndefined();

	SetEnvironment("LandRoute", undefined);

	SetEnvironment("LandShell", undefined);

	SetEnvironment("LandWorkbench", undefined);

	SetEnvironment("LandExtensionHost", undefined);

	SetEnvironment("LandTransport", undefined);

	SetEnvironment("LandCompile", undefined);

	const DefaultRecord = RouteFromEnv();

	expect(DefaultRecord).toEqual({
		Compile: ["Static", "ExtensionHost"],

		ExtensionHost: "CocoonNode",

		Route: "Sidecar",

		Shell: "Tauri",

		Transport: "TauriIPC",

		Workbench: "Static",
	});

	expect(PolicyOf(DefaultRecord).Transport).toBe("Loopback");

	SetEnvironment("LandRoute", "Custom");

	SetEnvironment("LandWorkbench", "Server");

	expect(PolicyFromEnv().Transport).toBe("Disabled");

	SetEnvironment("LandWorkbench", "Static");

	SetEnvironment("LandExtensionHost", "None");

	expect(PolicyFromEnv().Transport).toBe("Disabled");

	SetEnvironment("LandExtensionHost", "CocoonNode");

	SetEnvironment("LandWorkbench", "RemoteWeb");

	expect(PolicyFromEnv().Transport).toBe("Remote");

	SetEnvironment("LandWorkbench", "Static");

	SetEnvironment("LandTransport", "Bridge");

	expect(PolicyFromEnv().Transport).toBe("Bridge");

	SetEnvironment("LandTransport", "TauriIPC");

	expect(PolicyFromEnv().Transport).toBe("Loopback");

	SetEnvironment("LandCompile", "Static, ExtensionHost , IPC");

	expect(RouteFromEnv().Compile).toEqual(["Static", "ExtensionHost", "IPC"]);
};
