/**
 * # Cocoon/Source/Protocol/Reverse/Configuration/Function/ApplyInitializedConfiguration.ts: ApplyInitializedConfiguration.
 *
 * @module Protocol/Reverse/Configuration/Function/ApplyInitializedConfiguration
 */

import type ReverseState from "../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../Core/Dispatch/Function/ProxyOf.js";

import ConfigurationMirrorOf from "./ConfigurationMirrorOf.js";

import ConfigurationSignatureOf from "./ConfigurationSignatureOf.js";

/** Applies `$initializeConfiguration` once per identical snapshot. */

export default async (
	State: ReverseState,

	Data: any,
): Promise<void> => {

	const Mirror = ConfigurationMirrorOf(State);

	const Signature = ConfigurationSignatureOf(Data, {
		keys: [],
		overrides: [],
	});

	if (Mirror.Initialized && Mirror.Signature === Signature) return;

	const PreviousInitialized = Mirror.Initialized;

	const PreviousSignature = Mirror.Signature;

	const PreviousConfiguration = State.Configuration;

	Mirror.Initialized = true;

	Mirror.Signature = Signature;

	State.Configuration = Data;

	try {
		await ProxyOf(State, "ExtHostConfiguration").$initializeConfiguration(
			Data,
		);
	} catch (Failure: unknown) {
		Mirror.Initialized = PreviousInitialized;

		Mirror.Signature = PreviousSignature;

		State.Configuration = PreviousConfiguration;

		throw Failure;
	}
};
