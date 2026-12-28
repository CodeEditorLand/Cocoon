/**
 * # Cocoon/Source/Configuration/Route/Interface/RouteRecord.ts: one resolved route record.
 *
 * @module Configuration/Route/Interface/RouteRecord
 */

/** One resolved route record (mirrors Vine `Route::Record`). */
export default interface RouteRecord {

	readonly Route: string;

	readonly Shell: string;

	readonly Workbench: string;

	readonly ExtensionHost: string;

	readonly Transport: string;

	readonly Compile: readonly string[];
}
