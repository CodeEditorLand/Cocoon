/**
 * # Cocoon/Test/DropFileData/Value/OriginalFileRoot.ts: captures `globalThis._VSCODE_FILE_ROOT` before the drop-file tests override it.
 *
 * @module Test/DropFileData/Value/OriginalFileRoot
 */

/** Original `globalThis._VSCODE_FILE_ROOT` value captured at module load. */
export default (globalThis as any)._VSCODE_FILE_ROOT;
