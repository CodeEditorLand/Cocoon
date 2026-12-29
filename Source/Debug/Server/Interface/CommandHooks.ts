/**
 * # Cocoon/Source/Debug/Server/Interface/CommandHooks.ts: hook shape for the Debug server.
 *
 * @module Cocoon/Debug/Server/Interface/CommandHooks
 */

/**
 * Hook supplied by the Cocoon command-router so `/command` and `/commands`
 * can introspect the extension-host command registry without import cycles.
 * Register it through `RegisterHooks` after the command service is ready.
 */
export default interface CommandHooks {
	/** Returns an array of registered command IDs. */
	ListCommands?(): string[];

	/** Executes a registered command and returns the result. */
	ExecuteCommand?(ID: string, Args: readonly unknown[]): Promise<unknown>;

	/** Returns activated extension identifiers, if known. */
	ListExtensions?(): string[];

	/** Returns bridge health data merged into `/health` as `bridge`. */
	Health?():
		| Record<string, unknown>
		| Promise<Record<string, unknown>>;
}
