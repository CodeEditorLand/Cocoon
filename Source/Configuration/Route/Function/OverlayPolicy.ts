/**
 * # Cocoon/Source/Configuration/Route/Function/OverlayPolicy.ts: maps an overlay to its implied policy.
 *
 * @module Configuration/Route/Function/OverlayPolicy
 */

import type RelayPolicy from "../Interface/RelayPolicy.js";

import Overlays from "../Value/Overlays.js";

import PolicyByName from "./PolicyByName.js";

/** Maps an overlay name onto the policy of the route it implies (`undefined` for tier-only). */
export default (Overlay: string): RelayPolicy | undefined => {

	const Preset = Overlays.find(([Name]) => Name === Overlay)?.[1];

	return Preset ? PolicyByName(Preset) : undefined;
};
