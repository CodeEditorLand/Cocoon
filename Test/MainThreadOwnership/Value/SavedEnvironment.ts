/**
 * # Cocoon/Test/MainThreadOwnership/Value/SavedEnvironment.ts: original environment values recorded by `SetEnvironment`.
 *
 * @module Test/MainThreadOwnership/Value/SavedEnvironment
 */

/** Original `process.env` values captured before the MainThread ownership tests override them. */
/** Thin wrapper over the shared saved-environment map owned by Support/Environment.ts. */
export { SavedEnvironment as default } from "../../Support/Environment.js";
