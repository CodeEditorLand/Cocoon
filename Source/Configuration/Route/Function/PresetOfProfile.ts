/**
 * # Cocoon/Source/Configuration/Route/Function/PresetOfProfile.ts: maps a profile to its preset.
 *
 * @module Configuration/Route/Function/PresetOfProfile
 *
 * ## Contract
 *
 * - `Fn(Profile: string) -> string | undefined`: the `Body.Preset` of the
 *   generated `ProfilePresets` flat map row keyed by `Body.Profile`, or
 *   `undefined` when the profile is unknown.
 *
 * ## Limits
 *
 * - Pure table lookup; it does not validate the preset name or read the
 *   environment.
 */

import ProfilePresets from "../Value/ProfilePresets.js";

/** Maps a build profile name onto its preset name (mirrors Vine `Preset_Of_Profile`). */
export default (Profile: string): string | undefined => {
	return ProfilePresets[Profile]?.Body.Preset;
};
