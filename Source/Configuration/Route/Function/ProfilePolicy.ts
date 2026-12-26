/**
 * # Cocoon/Source/Configuration/Route/Function/ProfilePolicy.ts: maps a profile to its Vine policy.
 *
 * @module Configuration/Route/Function/ProfilePolicy
 */

import type RelayPolicy from "../Interface/RelayPolicy.js";

import PolicyByName from "./PolicyByName.js";

import PresetOfProfile from "./PresetOfProfile.js";

/** Maps a build profile name onto its Vine policy. */
export default (Profile: string): RelayPolicy | undefined => {

	const Preset = PresetOfProfile(Profile);

	return Preset ? PolicyByName(Preset) : undefined;
};
