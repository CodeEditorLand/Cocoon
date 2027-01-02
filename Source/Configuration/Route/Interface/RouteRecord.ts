/**
 * # Cocoon/Source/Configuration/Route/Interface/RouteRecord.ts: one resolved route record.
 *
 * @module Configuration/Route/Interface/RouteRecord
 *
 * ## Contract
 *
 * - `RouteRecord`: one resolved route record (`Route`, `Shell`, `Workbench`,
 *   `ExtensionHost`, `Transport`, `Compile`), mirroring Vine `Route::Record`.
 *
 * ## Limits
 *
 * - Type-only module: compiled JavaScript is `export {}`; it carries no
 *   runtime values.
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
