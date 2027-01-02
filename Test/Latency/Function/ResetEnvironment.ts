/**
 * # Cocoon/Test/Latency/Function/ResetEnvironment.ts: restores process.env after each latency test.
 *
 * @module Test/Latency/Function/ResetEnvironment
 */

/** Thin wrapper over the shared test environment restore owner. */
export { RestoreEnvironment as default } from "../../Support/Environment.js";
