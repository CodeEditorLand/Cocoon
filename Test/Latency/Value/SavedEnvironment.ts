/**
 * # Cocoon/Test/Latency/Value/SavedEnvironment.ts: original environment values recorded by `SetEnvironment`.
 *
 * @module Test/Latency/Value/SavedEnvironment
 */

/** Original `process.env` values captured before the latency tests override them. */
export default new Map<string, string | undefined>();
