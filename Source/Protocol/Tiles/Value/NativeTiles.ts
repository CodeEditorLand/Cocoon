/**
 * # Cocoon/Source/Protocol/Tiles/Value/NativeTiles.ts: native MainContext tile rows.
 *
 * @module Protocol/Tiles/Value/NativeTiles
 */

import type Tile from "../Interface/Tile.js";

import NativeHandlers from "../../MainContext/Value/NativeHandlers.js";

/** Native `MainContext` tile rows, derived from `NativeHandlers` keys. */
const NativeTiles: Tile[] = Object.keys(NativeHandlers)
	.sort()
	.map((Key) => {
		const Match = /^ExtHostRPC\/([^/]+)\/(\$[^/]+)$/.exec(Key)!;

		const Surface = `ExtHostRPC/${Match[1]!}`;

		const Method = Match[2]!;

		return {
			Evidence: `NativeHandlers:${Surface}/${Method}`,

			ID: `Cocoon/${Surface}/${Method}`,

			Kind: "Native" as const,

			Method,

			Surface,
		};
	});

export default NativeTiles;
