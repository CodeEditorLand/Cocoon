/**
 * # Cocoon/Source/Protocol/Reverse/Testing/Function/RunControllerTestsOf.ts: RunControllerTestsOf.
 *
 * @module Protocol/Reverse/Testing/Function/RunControllerTestsOf
 */

import { gRPCError, gRPCStatus } from "../../../Server.js";

import type ReverseState from "../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../Core/Dispatch/Function/ProxyOf.js";

import CancellationTokenStub from "../../Core/Value/CancellationTokenStub.js";

import TestIDValueOf from "./TestIDValueOf.js";

/**
 * Runs one or more ext-host test controller requests and adapts the vanilla
 * `{ error }` envelopes into Mountain's `TestResult` records.
 */

export default async (
	State: ReverseState,

	Payload: any,

	Method: string,
): Promise<any[]> => {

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
			throw new gRPCError(
				gRPCStatus.InvalidArgument,

				`Cocoon:Reverse:MissingControllerID:${Method}`,
			);
		}

		if (
			(typeof ProfileRaw !== "string" &&
				typeof ProfileRaw !== "number") ||
			String(ProfileRaw).length === 0
		) {
			throw new gRPCError(
				gRPCStatus.InvalidArgument,

				`Cocoon:Reverse:MissingProfileID:${Method}`,
			);
		}

		const Include = Array.isArray(Request?.include)

			? Request.include.map(TestIDValueOf)

			: [];

		const Exclude = Array.isArray(Request?.exclude)

			? Request.exclude.map(TestIDValueOf)

			: [];

		const RunIDRaw = Record.RunIdentifier ?? Record.runId ?? Request?.runId;

		// Upstream `ExtHostTesting.$runControllerTests` looks the profile up
		// in `Map<number, TestRunProfile>`; a stringified numeric id would
		// miss and silently run nothing.
		const ProfileCandidate =
			ProfileRaw !== null && typeof ProfileRaw === "object"
				? (ProfileRaw.id ?? ProfileRaw.profileId)

				: ProfileRaw;

		const ProfileNumber =
			typeof ProfileCandidate === "number"
				? ProfileCandidate
				: Number(ProfileCandidate);

		const ProfileID = Number.isFinite(ProfileNumber)

			? ProfileNumber
			: ProfileCandidate;

		Reqs = [
			{
				controllerId: String(ControllerRaw),

				excludeExtIds: Exclude,

				profileId: ProfileID,

				...(RunIDRaw !== undefined &&
				RunIDRaw !== null &&
				String(RunIDRaw).length > 0
					? { runId: String(RunIDRaw) }
					: {}),

				testIds: Include.length > 0 ? Include : [String(ControllerRaw)],
			},
		];
	}

	const Results = await ProxyOf(State, "ExtHostTesting").$runControllerTests(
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
				const ControllerID = String(Reqs[0]?.controllerId ?? "");

				Out.push({
					ErrorMessage: Result.error,

					FullName: ControllerID,

					Status: "Errored",

					TestIdentifier: ControllerID,
				});
			}
		}
	}

	return Out;
};
