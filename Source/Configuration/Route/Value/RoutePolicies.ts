/**
 * # Cocoon/Source/Configuration/Route/Value/RoutePolicies.ts: every named route and its policy row.
 *
 * @module Configuration/Route/Value/RoutePolicies
 */

import type RelayPolicy from "../Interface/RelayPolicy.js";

import BridgePolicy from "./BridgePolicy.js";

import DisabledPolicy from "./DisabledPolicy.js";

import LoopbackPolicy from "./LoopbackPolicy.js";

import RemotePolicy from "./RemotePolicy.js";

/** Every named route and its policy row (mirrors Vine `Route::ROUTES`). */
const RoutePolicies: ReadonlyArray<readonly [string, RelayPolicy]> = [
	// R1/R2: pure Node server and Tauri + node server (ServerWS, no Vine).
	["R1", DisabledPolicy],

	["R2", DisabledPolicy],

	// R3: Tauri + static workbench + Cocoon node ext host.
	["R3", LoopbackPolicy],

	// R4: static workbench, no extension host.
	["R4", DisabledPolicy],

	// R5: Tauri IPC route.
	["R5", LoopbackPolicy],

	// R6: WASM extension host.
	["R6", DisabledPolicy],

	// R7: legacy Electron.
	["R7", LoopbackPolicy],

	// R8: browser with Sky shell.
	["R8", LoopbackPolicy],

	// R9: Cocoon in-process.
	["R9", LoopbackPolicy],

	// R10: WebWorker extension host.
	["R10", DisabledPolicy],

	// R11: local server proxied through Mountain (ServerWS).
	["R11", DisabledPolicy],

	// R12: remote vscode-server.
	["R12", RemotePolicy],

	// R13: node server + Sky shell.
	["R13", DisabledPolicy],

	// R14: bundled workbench + Cocoon child + TauriIPC + IPC compile.
	["R14", LoopbackPolicy],

	// R15: browser + standalone Cocoon over WebSocket.
	["R15", DisabledPolicy],

	// R16: multi-host extension hosts.
	["R16", LoopbackPolicy],

	// R17: server extension host + Tauri renderer transport.
	["R17", DisabledPolicy],

	// R18: Grove WASM in webview/worker.
	["R18", DisabledPolicy],

	// R19: static workbench, no ext host, no server.
	["R19", DisabledPolicy],

	// R20: remote/tunnel.
	["R20", RemotePolicy],

	// R21-R23: WebWorker routes.
	["R21", DisabledPolicy],

	["R22", DisabledPolicy],

	["R23", DisabledPolicy],

	// R24: Cocoon <-> Mountain hop, NodeBridge (Bridge) and Rust parent.
	["R24", BridgePolicy],

	["R24-NodeBridge", BridgePolicy],

	["R24-RustParent", LoopbackPolicy],

	// R25: legacy TauriEvents bridge.
	["R25", LoopbackPolicy],

	// R26: TauriChannel transport.
	["R26", LoopbackPolicy],

	// R27: server proxied.
	["R27", DisabledPolicy],

	// R28: remote extension host.
	["R28", RemotePolicy],

	// R29: server + external browser.
	["R29", DisabledPolicy],

	// R30/R31: embedded and minimal embedded.
	["R30", LoopbackPolicy],

	["R31", LoopbackPolicy],

	// R32: Cocoon in-process.
	["R32", LoopbackPolicy],

	// R33/R34: headless ext host and headless worker.
	["R33", LoopbackPolicy],

	["R34", DisabledPolicy],

	// R35-R37: multi-window, multi-workspace, multi-host.
	["R35", LoopbackPolicy],

	["R36", LoopbackPolicy],

	["R37", LoopbackPolicy],

	// R38: remote tunnel.
	["R38", RemotePolicy],

	// R39-R43: portable, offline/PWA, hot reload, smoke, minimal shell.
	["R39", LoopbackPolicy],

	["R40", LoopbackPolicy],

	["R41", LoopbackPolicy],

	["R42", LoopbackPolicy],

	["R43", DisabledPolicy],

	// Route profile names and canonical Mountain presets.
	["Server", DisabledPolicy],

	["ServerBrowser", DisabledPolicy],

	["ServerNode", DisabledPolicy],

	["Static", DisabledPolicy],

	["Sidecar", LoopbackPolicy],

	["Sky", LoopbackPolicy],

	["Bundled", LoopbackPolicy],

	["Embedded", LoopbackPolicy],

	["Electron", LoopbackPolicy],

	["Grove", DisabledPolicy],

	["GroveWeb", DisabledPolicy],

	["IPC", LoopbackPolicy],

	["Minimal", DisabledPolicy],

	["Worker", DisabledPolicy],

	["WorkerBrowser", DisabledPolicy],

	["VineGRPC", LoopbackPolicy],

	["VineGRPCWeb", LoopbackPolicy],

	["SkyVineGRPCWeb", LoopbackPolicy],

	["BundledVineGRPCWeb", LoopbackPolicy],

	["WorkerVineGRPCWeb", DisabledPolicy],

	["Remote", RemotePolicy],

	["NodeBridge", BridgePolicy],

	["RustParent", LoopbackPolicy],

	["Headless", LoopbackPolicy],

	["HeadlessWorker", DisabledPolicy],

	["MultiWindow", LoopbackPolicy],

	["MultiWorkspace", LoopbackPolicy],

	["MultiHost", LoopbackPolicy],

	["Portable", LoopbackPolicy],

	["Offline", LoopbackPolicy],

	["HotReload", LoopbackPolicy],

	["Smoke", LoopbackPolicy],

	["WebWorker", DisabledPolicy],

	["GroveWASM", DisabledPolicy],

	["InProcess", LoopbackPolicy],
];

export default RoutePolicies;
