/**
 * # Cocoon/Source/Protocol/Reverse/Configuration/Function/ApplyAcceptedConfiguration.ts: ApplyAcceptedConfiguration.
 *
 * @module Protocol/Reverse/Configuration/Function/ApplyAcceptedConfiguration
 */

import type ReverseState from "../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../Core/Dispatch/Function/ProxyOf.js";

import ConfigurationMirrorOf from "./ConfigurationMirrorOf.js";

import ConfigurationSignatureOf from "./ConfigurationSignatureOf.js";

/** Applies one full configuration + change, suppressing duplicate senders. */

export default (async (
	State: ReverseState,

	Data: any,

	Change: { keys: any[]; overrides: any[] },): Promise<void> => {
	const Mirror = ConfigurationMirrorOf(State);

	const Signature = ConfigurationSignatureOf(Data, Change);

	if (Mirror.Signature === Signature) return;

	const PreviousSignature = Mirror.Signature;

	const PreviousConfiguration = State.Configuration;

	Mirror.Signature = Signature;

	State.Configuration = Data;

	try {
		const Configuration = ProxyOf(State, "ExtHostConfiguration");

		await Configuration.$acceptConfigurationChanged(Data, Change);
	} catch (Failure: unknown) {
		Mirror.Signature = PreviousSignature;

		State.Configuration = PreviousConfiguration;

		throw Failure;
	}
});
