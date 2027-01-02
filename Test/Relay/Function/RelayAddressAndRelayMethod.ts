/**
 * # Cocoon/Test/Relay/Function/RelayAddressAndRelayMethod.ts: test body proving `RelayAddress` and `RelayMethod` map the transport contract.
 *
 * @module Test/Relay/Function/RelayAddressAndRelayMethod
 */

import { expect } from "vitest";

import RelayAddress from "../../../Source/Protocol/Relay/Function/Address/RelayAddress.js";

import RelayMethod from "../../../Source/Protocol/Relay/Function/Method/RelayMethod.js";

import SetEnvironment from "./SetEnvironment.js";

/** Assert address resolution, shape-aware method mapping and ambiguous-name fallback. */
export default (): void => {
	SetEnvironment("LAND_MOUNTAIN_GRPC", undefined);

	SetEnvironment("MOUNTAIN_GRPC_HOST", undefined);

	SetEnvironment("MOUNTAIN_GRPC_PORT", undefined);

	expect(RelayAddress()).toBe("127.0.0.1:50051");

	SetEnvironment("MOUNTAIN_GRPC_PORT", "51051");

	expect(RelayAddress()).toBe("127.0.0.1:51051");

	SetEnvironment("LAND_MOUNTAIN_GRPC", "http://127.0.0.1:52052/");

	expect(RelayAddress()).toBe("127.0.0.1:52052");

	expect(
		RelayMethod(
			"ExtHostRPC/MainThreadDiaglogsShape",

			"$showOpenDialog",
		),
	).toBe("UserInterface.ShowOpenDialog");

	expect(
		RelayMethod(
			"ExtHostRPC/MainThreadDiaglogsShape",

			"$showSaveDialog",
		),
	).toBe("UserInterface.ShowSaveDialog");

	expect(
		RelayMethod(
			"ExtHostRPC/MainThreadQuickOpenShape",

			"$showInputBox",
		),
	).toBe("UserInterface.ShowInputBox");

	expect(
		RelayMethod(
			"ExtHostRPC/MainThreadCommandsShape",

			"$executeCommand",
		),
	).toBe("executeCommand");

	expect(
		RelayMethod(
			"ExtHostRPC/MainThreadWorkspaceShape",

			"$saveAll",
		),
	).toBe("saveAll");

	expect(
		RelayMethod(
			"ExtHostRPC/MainThreadMessageServiceShape",

			"$showMessage",
		),
	).toBe("showMessage");

	expect(
		RelayMethod(
			"ExtHostRPC/MainThreadTextEditorsShape",

			"$tryShowTextDocument",
		),
	).toBe("showTextDocument");

	expect(
		RelayMethod(
			"ExtHostRPC/MainThreadWorkspaceShape",

			"$startFileSearch",
		),
	).toBe("findFiles");

	expect(
		RelayMethod(
			"ExtHostRPC/MainThreadWorkspaceShape",

			"$startTextSearch",
		),
	).toBe("findTextInFiles");

	expect(
		RelayMethod(
			"ExtHostRPC/MainThreadSCMShape",

			"$registerSourceControl",
		),
	).toBe("$scm:registerSourceControl");

	expect(
		RelayMethod(
			"ExtHostRPC/MainThreadQuickDiffShape",

			"$registerQuickDiffProvider",
		),
	).toBe("$scm:registerQuickDiffProvider");

	expect(
		RelayMethod(
			"ExtHostRPC/MainThreadTerminalServiceShape",

			"$createTerminal",
		),
	).toBe("$terminal:create");

	expect(
		RelayMethod(
			"ExtHostRPC/MainThreadTerminalServiceShape",

			"$show",
		),
	).toBe("Terminal.Show");

	expect(
		RelayMethod(
			"ExtHostRPC/MainThreadTreeViewsShape",

			"$registerTreeViewDataProvider",
		),
	).toBe("$tree:register");

	expect(
		RelayMethod(
			"ExtHostRPC/MainThreadTreeViewsShape",

			"$reveal",
		),
	).toBe("tree.reveal");

	expect(
		RelayMethod(
			"ExtHostRPC/MainThreadWebviewsShape",

			"$postMessage",
		),
	).toBe("webview.postMessage");

	expect(
		RelayMethod(
			"ExtHostRPC/MainThreadWebviewViewsShape",

			"$registerWebviewViewProvider",
		),
	).toBe("webview.registerView");

	expect(
		RelayMethod(
			"ExtHostRPC/MainThreadStatusBarShape",

			"$setEntry",
		),
	).toBe("setEntry");

	expect(
		RelayMethod(
			"ExtHostRPC/MainThreadOutputServiceShape",

			"$register",
		),
	).toBe("output.create");

	expect(
		RelayMethod(
			"ExtHostRPC/MainThreadFileSystemShape",

			"$readFile",
		),
	).toBe("fs.readFile");

	expect(
		RelayMethod(
			"ExtHostRPC/MainThreadWorkspaceShape",

			"$save",
		),
	).toBe("Workspace.Save");

	expect(
		RelayMethod(
			"ExtHostRPC/MainThreadConfigurationShape",

			"$updateConfigurationOption",
		),
	).toBe("Configuration.Update");

	expect(
		RelayMethod(
			"ExtHostRPC/MainThreadQuickOpenShape",

			"$show",
		),
	).toBe("MainThreadQuickOpenShape.show");

	expect(
		RelayMethod(
			"ExtHostRPC/MainThreadDiagnosticsShape",

			"$clear",
		),
	).toBe("MainThreadDiagnosticsShape.clear");

	expect(
		RelayMethod("ExtHostRPC/MainThreadWindowShape", "plain"),
	).toBe("plain");
};
