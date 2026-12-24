/**
 * # Cocoon/Source/Configuration/Route/Value/ProfilePresets.ts: build profile to route preset mapping.
 *
 * @module Configuration/Route/Value/ProfilePresets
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

	["swc-bundle", "Bundled"],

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

	["debug-vine-grpc", "VineGRPC"],

	["debug-vine-grpc-web", "VineGRPCWeb"],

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
