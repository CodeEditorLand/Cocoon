/**
 * # Cocoon/Source/Configuration/Route/Function/OverlayPolicy.ts: maps an overlay to its implied policy.
 *
 * @module Configuration/Route/Function/OverlayPolicy
 *
 * ## Contract
 *
 * - `Fn(Overlay: string) -> RelayPolicy | undefined`: the policy of the
 *   optional `Body.Preset` the generated `Overlays` flat map row keyed by
 *   `Body.Name` implies (through `PolicyByName`), or `undefined` when the
 *   overlay is unknown or implies no preset (tier-only).
 *
 * ## Limits
 *
 * - Pure table lookup; it does not validate that `Overlay` is a known overlay
 *   name.
 */

import type RelayPolicy from "../Interface/RelayPolicy.js";
import Overlays from "../Value/Overlays.js";
import PolicyByName from "./PolicyByName.js";

/** Maps an overlay name onto the policy of the route it implies (`undefined` for tier-only). */
export default (Overlay: string): RelayPolicy | undefined => {
	const Preset = Overlays[Overlay]?.Body.Preset;

	return Preset ? PolicyByName(Preset) : undefined;
};
