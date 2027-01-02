/**
 * # Cocoon/Test/RelayIntegration/Function/ResetEnvironment.ts: restores `process.env` after each Relay integration test.
 *
 * @module Test/RelayIntegration/Function/ResetEnvironment
 */

/** Thin wrapper over the shared test environment restore owner. */
export { RestoreEnvironment as default } from "../../Support/Environment.js";
