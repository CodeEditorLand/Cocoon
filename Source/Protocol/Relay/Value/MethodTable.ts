/**
 * # Cocoon/Source/Protocol/Relay/Value/MethodTable.ts: wire-name mapping table and fallback sets for RelayMethod.
 *
 * @module Protocol/Relay/Value/MethodTable
 */

/**
 * The `MethodTable`, `SCMSurfaces` and `AmbiguousNames` declarations stay in
 * this one leaf because Maintain's `Derive::Relay::Record::Table` reader
 * extracts all three names from a single source text.
 */

/** Shapes whose methods Mountain's SCM domain matches under `$scm:`. */
const SCMSurfaces = new Set(["MainThreadSCMShape", "MainThreadQuickDiffShape"]);

/**
 * Shape-aware canonical wire names (`<Shape>/$<method>` -> Mountain method).
 * Kept local to Relay so the mapping is deterministic and JSON-serializable;
 * the surface is never sent on the wire.
 */
const MethodTable: Readonly<Record<string, string>> = {
	"MainThreadCommandsShape/$executeCommand": "executeCommand",

	"MainThreadCommandsShape/$getCommands": "getCommands",

	"MainThreadCommandsShape/$registerCommand": "registerCommand",

	"MainThreadCommandsShape/$unregisterCommand": "unregisterCommand",

	"MainThreadConfigurationShape/$removeConfigurationOption":
		"Configuration.Update",

	"MainThreadConfigurationShape/$updateConfigurationOption":
		"Configuration.Update",

	"MainThreadDiaglogsShape/$showOpenDialog": "UserInterface.ShowOpenDialog",

	"MainThreadDiaglogsShape/$showSaveDialog": "UserInterface.ShowSaveDialog",

	"MainThreadFileSystemShape/$copy": "fs.copy",

	"MainThreadFileSystemShape/$delete": "fs.delete",

	"MainThreadFileSystemShape/$mkdir": "fs.createDir",

	"MainThreadFileSystemShape/$readFile": "fs.readFile",

	"MainThreadFileSystemShape/$readdir": "fs.readdir",

	"MainThreadFileSystemShape/$rename": "fs.rename",

	"MainThreadFileSystemShape/$stat": "fs.stat",

	"MainThreadFileSystemShape/$unregisterProvider":
		"unregisterFileSystemProvider",

	"MainThreadFileSystemShape/$writeFile": "fs.writeFile",

	"MainThreadMessageServiceShape/$showMessage": "showMessage",

	"MainThreadOutputServiceShape/$close": "output.dispose",

	"MainThreadOutputServiceShape/$dispose": "output.dispose",

	"MainThreadOutputServiceShape/$register": "output.create",

	"MainThreadOutputServiceShape/$reveal": "output.show",

	"MainThreadOutputServiceShape/$show": "output.show",

	"MainThreadOutputServiceShape/$update": "output.replace",

	"MainThreadQuickOpenShape/$showInputBox": "UserInterface.ShowInputBox",

	"MainThreadStatusBarShape/$disposeEntry": "$statusBar:dispose",

	"MainThreadStatusBarShape/$setEntry": "$statusBar:set",

	"MainThreadTerminalServiceShape/$createTerminal": "$terminal:create",

	"MainThreadTerminalServiceShape/$dispose": "$terminal:dispose",

	"MainThreadTerminalServiceShape/$hide": "Terminal.Hide",

	"MainThreadTerminalServiceShape/$registerProfileProvider":
		"Terminal.RegisterProfileProvider",

	"MainThreadTerminalServiceShape/$resize": "Terminal.Resize",

	"MainThreadTerminalServiceShape/$sendText": "$terminal:sendText",

	"MainThreadTerminalServiceShape/$setEnvironmentVariableCollection":
		"$terminal:setEnvironmentVariableCollection",

	"MainThreadTerminalServiceShape/$show": "Terminal.Show",

	"MainThreadTerminalServiceShape/$unregisterProfileProvider":
		"Terminal.UnregisterProfileProvider",

	"MainThreadTerminalShellIntegrationShape/$executeCommand": "executeCommand",

	"MainThreadTextEditorsShape/$showTextDocument": "showTextDocument",

	"MainThreadTextEditorsShape/$tryShowTextDocument": "showTextDocument",

	"MainThreadTreeViewsShape/$disposeTree": "tree.dispose",

	"MainThreadTreeViewsShape/$refresh": "$tree:refresh",

	"MainThreadTreeViewsShape/$registerTreeViewDataProvider": "$tree:register",

	"MainThreadTreeViewsShape/$resolveDropFileData":
		"$tree:resolveDropFileData",

	"MainThreadTreeViewsShape/$reveal": "tree.reveal",

	"MainThreadTreeViewsShape/$setBadge": "$tree:setBadge",

	"MainThreadTreeViewsShape/$setMessage": "$tree:setMessage",

	"MainThreadTreeViewsShape/$setTitle": "$tree:setTitle",

	"MainThreadWebviewPanelsShape/$createWebviewPanel": "$webview:create",

	"MainThreadWebviewPanelsShape/$disposeWebview": "webview.dispose",

	"MainThreadWebviewPanelsShape/$reveal": "webview.reveal",

	"MainThreadWebviewPanelsShape/$setIconPath": "webview.setIconPath",

	"MainThreadWebviewPanelsShape/$setTitle": "webview.setTitle",

	"MainThreadWebviewViewsShape/$registerWebviewViewProvider":
		"webview.registerView",

	"MainThreadWebviewViewsShape/$setWebviewViewBadge": "webview.setViewBadge",

	"MainThreadWebviewViewsShape/$setWebviewViewDescription":
		"webview.setViewDescription",

	"MainThreadWebviewViewsShape/$setWebviewViewTitle": "webview.setViewTitle",

	"MainThreadWebviewViewsShape/$show": "webview.show",

	"MainThreadWebviewViewsShape/$unregisterWebviewViewProvider":
		"webview.unregisterView",

	"MainThreadWebviewsShape/$postMessage": "webview.postMessage",

	"MainThreadWebviewsShape/$setHtml": "webview.setHtml",

	"MainThreadWebviewsShape/$setOptions": "webview.setOptions",

	"MainThreadWorkspaceShape/$isResourceTrusted":
		"Workspace.IsResourceTrusted",

	"MainThreadWorkspaceShape/$requestResourceTrust":
		"Workspace.RequestResourceTrust",

	"MainThreadWorkspaceShape/$save": "Workspace.Save",

	"MainThreadWorkspaceShape/$saveAll": "saveAll",

	"MainThreadWorkspaceShape/$saveAs": "Workspace.SaveAs",

	"MainThreadWorkspaceShape/$startFileSearch": "findFiles",

	"MainThreadWorkspaceShape/$startTextSearch": "findTextInFiles",

	"MainThreadWorkspaceShape/$updateWorkspaceFolders":
		"$updateWorkspaceFolders",
};

/** Stripped names that need a shape-qualified fallback when unmapped. */
const AmbiguousNames = new Set([
	"show",

	"dispose",

	"reveal",

	"register",

	"close",

	"update",

	"clear",

	"refresh",

	"postMessage",

	"setHtml",

	"setOptions",

	"setTitle",

	"setMessage",

	"setBadge",
]);

/** Wire-name mapping policy used by `RelayMethod`. */
export default { AmbiguousNames, MethodTable, SCMSurfaces };
