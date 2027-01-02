/**
 * # Cocoon/Test/Relay/Value/SavedEnvironment.ts: original environment values recorded by `SetEnvironment`.
 *
 * @module Test/Relay/Value/SavedEnvironment
 */

/** Original `process.env` values captured before the Relay transport tests override them. */
/** Thin wrapper over the shared saved-environment map owned by Support/Environment.ts. */
export { SavedEnvironment as default } from "../../Support/Environment.js";
