/**
 * # Cocoon/Source/Configuration/Route/Function/ProfilePolicy.ts: maps a profile to its Vine policy.
 *
 * @module Configuration/Route/Function/ProfilePolicy
 *
 * ## Contract
 *
 * - `Fn(Profile: string) -> RelayPolicy | undefined`: maps `Profile` through
 *   `PresetOfProfile` to its preset and then through `PolicyByName` to the
 *   policy; `undefined` when either step misses.
 *
 * ## Limits
 *
 * - Pure tables; it does not read the environment.
 */

import type RelayPolicy from "../Interface/RelayPolicy.js";
import PolicyByName from "./PolicyByName.js";
import PresetOfProfile from "./PresetOfProfile.js";

/** Maps a build profile name onto its Vine policy. */
export default (Profile: string): RelayPolicy | undefined => {
	const Preset = PresetOfProfile(Profile);

	return Preset ? PolicyByName(Preset) : undefined;
};
