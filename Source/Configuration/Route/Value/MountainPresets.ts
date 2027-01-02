/**
 * # Cocoon/Source/Configuration/Route/Value/MountainPresets.ts: canonical Mountain route preset rows.
 *
 * @module Configuration/Route/Value/MountainPresets
 *
 * ## Contract
 *
 * - `MountainPresets`: the 23 canonical Mountain route preset rows, each with
 *   `Name`, `Shell`, `Workbench`, `ExtensionHost`, `Transport` and `Compile`,
 *   mirroring Mountain `Route::PRESETS`; `PresetRecord` resolves one row by
 *   `Name`.
 *
 * ## Limits
 *
 * - Read-only table; it does not validate the dimension values or read the
 *   environment.
 * - Mirrors Mountain's table; update both owners together when a preset
 *   changes.
 */

/** Canonical Mountain route preset rows (mirrors Mountain `Route::PRESETS`). */
const MountainPresets: ReadonlyArray<{
	readonly Name: string;

	readonly Shell: string;

	readonly Workbench: string;

	readonly ExtensionHost: string;

	readonly Transport: string;

	readonly Compile: readonly string[];
}> = [
	{
		Compile: ["Static", "ExtensionHost"],

		ExtensionHost: "CocoonNode",

		Name: "Bundled",

		Shell: "Tauri",

		Transport: "TauriIPC",

		Workbench: "Bundled",
	},

	{
		Compile: ["Static", "ExtensionHost"],

		ExtensionHost: "CocoonNode",

		Name: "BundledVinegRPCWeb",

		Shell: "Tauri",

		Transport: "VinegRPCWeb",

		Workbench: "Bundled",
	},

	{
		Compile: ["Desktop"],

		ExtensionHost: "ServerNode",

		Name: "Electron",

		Shell: "Electron",

		Transport: "ElectronIPC",

		Workbench: "Desktop",
	},

	{
		Compile: ["Static", "ExtensionHost"],

		ExtensionHost: "CocoonNode",

		Name: "Embedded",

		Shell: "Tauri",

		Transport: "TauriIPC",

		Workbench: "Embedded",
	},

	{
		Compile: ["Static", "ExtensionHost"],

		ExtensionHost: "GroveWASM",

		Name: "Grove",

		Shell: "Tauri",

		Transport: "TauriIPC",

		Workbench: "Static",
	},

	{
		Compile: ["Static", "ExtensionHost"],

		ExtensionHost: "GroveWASM",

		Name: "GroveWeb",

		Shell: "Browser",

		Transport: "WebSocketDirect",

		Workbench: "Bundled",
	},

	{
		Compile: ["ExtensionHost"],

		ExtensionHost: "CocoonNode",

		Name: "Headless",

		Shell: "Node",

		Transport: "WebSocketDirect",

		Workbench: "None",
	},

	{
		Compile: ["Static", "ExtensionHostWorker"],

		ExtensionHost: "WebWorker",

		Name: "HeadlessWorker",

		Shell: "Node",

		Transport: "WebSocketDirect",

		Workbench: "None",
	},

	{
		Compile: ["IPC"],

		ExtensionHost: "CocoonNode",

		Name: "IPC",

		Shell: "Tauri",

		Transport: "TauriChannel",

		Workbench: "Bundled",
	},

	{
		Compile: ["Static"],

		ExtensionHost: "None",

		Name: "Minimal",

		Shell: "Tauri",

		Transport: "TauriIPC",

		Workbench: "Embedded",
	},

	{
		Compile: ["Static"],

		ExtensionHost: "ServerNode",

		Name: "Remote",

		Shell: "Tauri",

		Transport: "ServerWS",

		Workbench: "RemoteWeb",
	},

	{
		Compile: ["Server"],

		ExtensionHost: "ServerNode",

		Name: "Server",

		Shell: "Tauri",

		Transport: "ServerWS",

		Workbench: "Server",
	},

	{
		Compile: ["Server"],

		ExtensionHost: "ServerNode",

		Name: "ServerBrowser",

		Shell: "Browser",

		Transport: "ServerWS",

		Workbench: "Server",
	},

	{
		Compile: ["Server"],

		ExtensionHost: "ServerNode",

		Name: "ServerNode",

		Shell: "Node",

		Transport: "ServerWS",

		Workbench: "Server",
	},

	{
		Compile: ["Static", "ExtensionHost"],

		ExtensionHost: "CocoonNode",

		Name: "Sidecar",

		Shell: "Tauri",

		Transport: "TauriIPC",

		Workbench: "Static",
	},

	{
		Compile: ["Static", "ExtensionHost"],

		ExtensionHost: "CocoonNode",

		Name: "Sky",

		Shell: "Tauri",

		Transport: "TauriIPC",

		Workbench: "Sky",
	},

	{
		Compile: ["Static", "ExtensionHost"],

		ExtensionHost: "CocoonNode",

		Name: "SkyVinegRPCWeb",

		Shell: "Tauri",

		Transport: "VinegRPCWeb",

		Workbench: "Sky",
	},

	{
		Compile: ["Static"],

		ExtensionHost: "None",

		Name: "Static",

		Shell: "Tauri",

		Transport: "TauriIPC",

		Workbench: "Static",
	},

	{
		Compile: ["Static", "ExtensionHost"],

		ExtensionHost: "CocoonNode",

		Name: "VinegRPC",

		Shell: "Tauri",

		Transport: "VinegRPC",

		Workbench: "Static",
	},

	{
		Compile: ["Static", "ExtensionHost"],

		ExtensionHost: "CocoonNode",

		Name: "VinegRPCWeb",

		Shell: "Tauri",

		Transport: "VinegRPCWeb",

		Workbench: "Static",
	},

	{
		Compile: ["Static", "ExtensionHostWorker"],

		ExtensionHost: "WebWorker",

		Name: "Worker",

		Shell: "Tauri",

		Transport: "TauriIPC",

		Workbench: "Static",
	},

	{
		Compile: ["Static", "ExtensionHostWorker"],

		ExtensionHost: "WebWorker",

		Name: "WorkerBrowser",

		Shell: "Browser",

		Transport: "WebSocketDirect",

		Workbench: "Bundled",
	},

	{
		Compile: ["Static", "ExtensionHostWorker"],

		ExtensionHost: "WebWorker",

		Name: "WorkerVinegRPCWeb",

		Shell: "Tauri",

		Transport: "VinegRPCWeb",

		Workbench: "Static",
	},
];

export default MountainPresets;
