/**
 * # Cocoon/Test/Relay/Value/SavedEnvironment.ts: original environment values recorded by `SetEnvironment`.
 *
 * @module Test/Relay/Value/SavedEnvironment
 */

/** Original `process.env` values captured before the Relay transport tests override them. */
export default new Map<string, string | undefined>();
