/**
 * # Cocoon/Source/Configuration/Route/Function/PresetOfProfile.ts: maps a profile to its preset.
 *
 * @module Configuration/Route/Function/PresetOfProfile
 */

import ProfilePresets from "../Value/ProfilePresets.js";

/** Maps a build profile name onto its preset name (mirrors Vine `Preset_Of_Profile`). */
export default (Profile: string): string | undefined => {

	return ProfilePresets.find(([Name]) => Name === Profile)?.[1];
};
