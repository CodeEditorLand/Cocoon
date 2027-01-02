/**
 * # Cocoon/Test/MainThreadOwnership/Value/SavedEnvironment.ts: original environment values recorded by `SetEnvironment`.
 *
 * @module Test/MainThreadOwnership/Value/SavedEnvironment
 */

/** Original `process.env` values captured before the MainThread ownership tests override them. */
export default new Map<string, string | undefined>();
