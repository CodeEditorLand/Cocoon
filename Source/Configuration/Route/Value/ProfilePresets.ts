/**
 * # Cocoon/Source/Configuration/Route/Value/ProfilePresets.ts: build profile to route preset mapping.
 *
 * @module Configuration/Route/Value/ProfilePresets
 *
 * ## Contract
 *
 * - `ProfilePresets`: the 38 build profile names mapped to route preset names
 *   (37 Vine profiles plus Mountain's `oxc-bundle`), mirroring Vine
 *   `Route::PROFILES`; `PresetOfProfile` resolves one row by profile.
 *
 * ## Limits
 *
 * - Read-only table; it does not validate the preset names or read the
 *   environment.
 */

/** Build profile -> route preset mapping (mirrors Vine `Route::PROFILES`). */
const ProfilePresets: ReadonlyArray<readonly [string, string]> = [
	["bundler-preparation", "Bundled"],

	["debug", "Sidecar"],

	["debug-bundled-all", "Bundled"],

	["debug-browser-bundled", "WorkerBrowser"],

	["debug-electron", "Electron"],

	["debug-electron-bundled", "Electron"],

	["debug-mountain", "Sidecar"],

	["debug-sessions-bundled", "Bundled"],

	["debug-workbench-bundled", "Bundled"],

	["production", "Sidecar"],

	["release", "Sidecar"],

	["web-browser", "ServerBrowser"],

	["oxc-bundle", "Bundled"],

	["debug-bundled", "Bundled"],

	["debug-embedded", "Embedded"],

	["debug-headless", "Headless"],

	["debug-ipc", "IPC"],

	["debug-minimal", "Minimal"],

	["debug-remote", "Remote"],

	["debug-server", "Server"],

	["debug-sidecar", "Sidecar"],

	["debug-sky", "Sky"],

	["debug-static", "Static"],

	["debug-vine-grpc", "VinegRPC"],

	["debug-vine-grpc-web", "VinegRPCWeb"],

	["debug-worker", "Worker"],

	["production-bundled", "Bundled"],

	["production-embedded", "Embedded"],

	["production-headless", "Headless"],

	["production-ipc", "IPC"],

	["production-minimal", "Minimal"],

	["production-remote", "Remote"],

	["production-server", "Server"],

	["production-sidecar", "Sidecar"],

	["production-sky", "Sky"],

	["production-worker", "Worker"],

	["release-embedded", "Embedded"],

	["release-ipc", "IPC"],
];

export default ProfilePresets;
