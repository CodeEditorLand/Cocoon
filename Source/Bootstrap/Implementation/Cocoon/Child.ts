/**
 * # Cocoon/Source/Bootstrap/Implementation/Cocoon/Child.ts: extension-host child variant.
 *
 * @module Bootstrap/Cocoon/Child
 *
 * ## Contract
 *
 * - `ChildEnvironment(Out, ParentPID?) -> Record<string, string>`: the child
 *   environment map - `LAND_VSCODE_OUT`, `VSCODE_EXTHOST_IPC_HOOK`,
 *   `VSCODE_PARENT_PID` and `_VSCODE_FILE_ROOT` - with `VSCODE_PARENT_PID`
 *   defaulting to the current process id.
 * - `RunChild(Out, ParentPID?) -> Promise<void>`: applies the child environment
 *   (`_VSCODE_FILE_ROOT`, `LAND_VSCODE_OUT`, `VSCODE_PARENT_PID`) and imports
 *   the vanilla `vs/workbench/api/node/extensionHostProcess.js` from `Out`; no
 *   listener, no `RPCProtocol` and no `MainContext` handlers.
 * - `MUST` be selected only when the route/hosting variant is `Child`
 *   (`LAND_EXTHOST_CHILD=1`); `Main.ts` delegates to it and returns.
 *
 * ## Limits
 *
 * - Imports the compiled extension host from the Rest output; it does not
 *   verify the entry exists before importing (the import error is explicit).
 * - Inherits the current process environment plus the child keys; no sandboxing.
 *
 * The implementation lives in `Bootstrap/Implementation/Cocoon/Child/`; this
 * module is the compatibility barrel and bundle entry re-exporting the
 * functions.
 */

export { default as ChildEnvironment } from "./Child/Function/ChildEnvironment.js";

export { default as RunChild } from "./Child/Function/RunChild.js";
