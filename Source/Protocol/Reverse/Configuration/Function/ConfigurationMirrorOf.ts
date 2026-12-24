/**
 * # Cocoon/Source/Protocol/Reverse/Configuration/Function/ConfigurationMirrorOf.ts: ConfigurationMirrorOf.
 *
 * @module Protocol/Reverse/Configuration/Function/ConfigurationMirrorOf
 */

import type ReverseConfigurationMirror from "../../Contract/Interface/ReverseConfigurationMirror.js";

import type ReverseState from "../../Contract/Interface/ReverseState.js";

import ConfigurationMirrors from "../State/ConfigurationMirrors.js";

/** Returns (creating on first use) the configuration mirror for `State`. */

export default (
	State: ReverseState,): ReverseConfigurationMirror => {
	let Mirror = ConfigurationMirrors.get(State);

	if (!Mirror) {
		Mirror = {
			Initialized: false,

			Signature: undefined,
		};

		ConfigurationMirrors.set(State, Mirror);
	}

	return Mirror;
};
