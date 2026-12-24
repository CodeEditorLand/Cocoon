/**
 * # Cocoon/Source/Protocol/Reverse/Testing/Function/RunControllerTestsOf.ts: RunControllerTestsOf.
 *
 * @module Protocol/Reverse/Testing/Function/RunControllerTestsOf
 */

import { GrpcError, GrpcStatus } from "../../../Server.js";

import type ReverseState from "../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../Core/Dispatch/Function/ProxyOf.js";

import CancellationTokenStub from "../../Core/Value/CancellationTokenStub.js";

import TestIdValueOf from "./TestIdValueOf.js";

/**
 * Runs one or more ext-host test controller requests and adapts the vanilla
 * `{ error }` envelopes into Mountain's `TestResult` records.
 */

export default (async (
	State: ReverseState,

	Payload: any,

	Method: string,): Promise<any[]> => {
	const Record =
		Payload && typeof Payload === "object" && !Array.isArray(Payload)
			? Payload
			: {};

	let Reqs: any[];

	if (Array.isArray(Payload)) {
		Reqs = Payload;
	} else if (Array.isArray(Record.reqs)) {
		Reqs = Record.reqs;
	} else if (Array.isArray(Record.requests)) {
		Reqs = Record.requests;
	} else {
		const Request =
			Record.TestRunRequest ??
			Record.testRunRequest ??
			Record.request ??
			Record;

		const ControllerRaw =
			Record.ControllerIdentifier ??
			Record.controllerIdentifier ??
			Record.ControllerID ??
			Record.controllerId ??
			Request?.controllerId ??
			Request?.controllerIdentifier;

		const ProfileRaw =
			Record.ProfileIdentifier ??
			Record.profileIdentifier ??
			Record.ProfileID ??
			Record.profileId ??
			Request?.profileId ??
			Request?.profileID ??
			Request?.profile;

		if (
			(typeof ControllerRaw !== "string" &&
				typeof ControllerRaw !== "number") ||
			String(ControllerRaw).length === 0
		) {
			throw new GrpcError(
				GrpcStatus.InvalidArgument,

				`Cocoon:Reverse:MissingControllerId:${Method}`,
			);
		}

		if (
			(typeof ProfileRaw !== "string" &&
				typeof ProfileRaw !== "number") ||
			String(ProfileRaw).length === 0
		) {
			throw new GrpcError(
				GrpcStatus.InvalidArgument,

				`Cocoon:Reverse:MissingProfileId:${Method}`,
			);
		}

		const Include = Array.isArray(Request?.include)
			? Request.include.map(TestIdValueOf)
			: [];

		const Exclude = Array.isArray(Request?.exclude)
			? Request.exclude.map(TestIdValueOf)
			: [];

		const RunIdRaw = Record.RunIdentifier ?? Record.runId ?? Request?.runId;

		Reqs = [
			{
				controllerId: String(ControllerRaw),

				excludeExtIds: Exclude,

				profileId: String(ProfileRaw),

				...(RunIdRaw !== undefined &&
				RunIdRaw !== null &&
				String(RunIdRaw).length > 0
					? { runId: String(RunIdRaw) }
					: {}),

				testIds: Include.length > 0 ? Include : [String(ControllerRaw)],
			},
		];
	}

	const Testing = ProxyOf(State, "ExtHostTesting");

	const Results = await Testing.$runControllerTests(
		Reqs,

		CancellationTokenStub,
	);

	const Out: any[] = [];

	if (Array.isArray(Results)) {
		for (const Result of Results) {
			if (
				Result &&
				typeof Result === "object" &&
				typeof Result.error === "string" &&
				Result.error.length > 0
			) {
				const ControllerId = String(Reqs[0]?.controllerId ?? "");

				Out.push({
					ErrorMessage: Result.error,

					FullName: ControllerId,

					Status: "Errored",

					TestIdentifier: ControllerId,
				});
			}
		}
	}

	return Out;
});
