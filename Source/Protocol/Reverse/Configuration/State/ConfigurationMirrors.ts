/**
 * # Cocoon/Source/Protocol/Reverse/Configuration/State/ConfigurationMirrors.ts: ConfigurationMirrors.
 *
 * @module Protocol/Reverse/Configuration/State/ConfigurationMirrors
 */

import type ReverseConfigurationMirror from "../../Contract/Interface/ReverseConfigurationMirror.js";

import type ReverseState from "../../Contract/Interface/ReverseState.js";

const ConfigurationMirrors = new WeakMap<
	ReverseState,

	ReverseConfigurationMirror
>();

export default ConfigurationMirrors;
