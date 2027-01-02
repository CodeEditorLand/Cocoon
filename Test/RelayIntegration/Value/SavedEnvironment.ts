/**
 * # Cocoon/Test/RelayIntegration/Value/SavedEnvironment.ts: original environment values recorded by `SetEnvironment`.
 *
 * @module Test/RelayIntegration/Value/SavedEnvironment
 */

/** Original `process.env` values captured before the Relay integration tests override them. */
/** Thin wrapper over the shared saved-environment map owned by Support/Environment.ts. */
export { SavedEnvironment as default } from "../../Support/Environment.js";
