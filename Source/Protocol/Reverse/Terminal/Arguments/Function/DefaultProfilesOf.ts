/**
 * # Cocoon/Source/Protocol/Reverse/Terminal/Arguments/Function/DefaultProfilesOf.ts: DefaultProfilesOf.
 *
 * @module Protocol/Reverse/Terminal/Arguments/Function/DefaultProfilesOf
 */

import { gRPCError, gRPCStatus } from "../../../../Server.js";

/** Extracts the default and automation profiles from a payload. */

export default (
	Payload: any,

	Method: string,
): { Profile: any; AutomationProfile: any } => {

	let Profile: any;

	let AutomationProfile: any;

	if (Array.isArray(Payload)) {
		Profile = Payload[0];

		AutomationProfile = Payload[1];
	} else if (Payload && typeof Payload === "object") {
		Profile =
			Payload.profile ??
			Payload.defaultProfile ??
			(Payload.path !== undefined ? Payload : undefined);

		AutomationProfile = Payload.automationProfile ?? Payload.automation;
	}

	if (!Profile || typeof Profile !== "object" || Array.isArray(Profile)) {
		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			`Cocoon:Reverse:MissingDefaultProfile:${Method}`,
		);
	}

	if (
		AutomationProfile !== undefined &&
		(AutomationProfile === null ||
			typeof AutomationProfile !== "object" ||
			Array.isArray(AutomationProfile))
	) {
		AutomationProfile = undefined;
	}

	return { AutomationProfile, Profile };
};
