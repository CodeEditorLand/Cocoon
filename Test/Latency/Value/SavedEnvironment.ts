/**
 * # Cocoon/Test/Latency/Value/SavedEnvironment.ts: original environment values recorded by `SetEnvironment`.
 *
 * @module Test/Latency/Value/SavedEnvironment
 */

/** Original `process.env` values captured before the latency tests override them. */
/** Thin wrapper over the shared saved-environment map owned by Support/Environment.ts. */
export { SavedEnvironment as default } from "../../Support/Environment.js";
