/**
 * # Cocoon/Source/Configuration/Variants/Value/TransportVariants.ts: derived extension-host transport variant mapping.
 *
 * @module Configuration/Variants/Value/TransportVariants
 *
 * ## Contract
 *
 * - `TransportVariants` is derived at module load from the generated FeatureCore
 *   profile transport/extension-host dimensions and the canonical
 *   `BridgePolicy`: route transports map to the Cocoon transport variants
 *   (`ServerWS` -> `InheritedSocket`, `WsDirect`/`WebSocketDirect` -> `Stdio`,
 *   `Bridge` policy -> `Bridge`, `WebWorker` host -> `MessagePort`, remaining
 *   route transports -> `Pipe`).
 * - `Reason` names the contributing FeatureCore profile evidence or the bridge
 *   route policy; no hand-maintained transport table exists here.
 *
 * ## Limits
 *
 * - Derived at module load from the generated FeatureCore rows and
 *   `BridgePolicy`; it does not open transports or probe availability.
 * - Only the derived transport rows exist; unknown names are absent from the
 *   map.
 */

import {
	ProfileKind,
	ProfileNames,
} from "@codeeditorland/common/Generated/FeatureCore/Runtime.js";

import BridgePolicy from "../../Route/Value/BridgePolicy.js";
import type TransportRow from "../Interface/TransportRow.js";

type Evidence = {
	Profiles: string[];

	RouteTransports: string[];
};

const CocoonTransportOf = (RouteTransport: string): string => {
	switch (RouteTransport) {
		case "ServerWS":
			return "InheritedSocket";

		case "WsDirect":
		case "WebSocketDirect":
			return "Stdio";

		case "Bridge":
			return "Bridge";

		default:
			return "Pipe";
	}
};

const AddEvidence = (
	EvidenceByTransport: Map<string, Evidence>,

	Name: string,

	Profile: string | undefined,

	RouteTransport: string,
): void => {
	let Current = EvidenceByTransport.get(Name);

	if (!Current) {
		Current = { Profiles: [], RouteTransports: [] };

		EvidenceByTransport.set(Name, Current);
	}

	if (Profile && !Current.Profiles.includes(Profile)) {
		Current.Profiles.push(Profile);
	}

	if (!Current.RouteTransports.includes(RouteTransport)) {
		Current.RouteTransports.push(RouteTransport);
	}
};

const EvidenceByTransport = ((): Map<string, Evidence> => {
	const Out = new Map<string, Evidence>();

	for (const Profile of ProfileNames) {
		const Kind = ProfileKind[Profile];

		if (!Kind) continue;

		AddEvidence(
			Out,

			CocoonTransportOf(Kind.Transport),

			Profile,

			Kind.Transport,
		);

		if (Kind.ExtensionHost === "WebWorker") {
			AddEvidence(Out, "MessagePort", Profile, Kind.Transport);
		}
	}

	if (BridgePolicy.Transport === "Bridge") {
		AddEvidence(Out, "Bridge", undefined, BridgePolicy.Transport);
	}

	return Out;
})();

const ReasonOf = (Name: string, Evidence: Evidence): string => {
	const Transports = [...Evidence.RouteTransports].sort().join(", ");

	if (Evidence.Profiles.length === 0) {
		return `route policy BridgePolicy (${BridgePolicy.Transport}): ${BridgePolicy.Transport} envelope transport for the Cocoon ${Name} hop`;
	}

	const Profiles = Evidence.Profiles.slice(0, 8).join(", ");

	const Suffix =
		Evidence.Profiles.length > 8
			? ` (+${Evidence.Profiles.length - 8} more)`
			: "";

	return `FeatureCore profile(s) (${Profiles}${Suffix}) with route transport=${Transports} select the Cocoon ${Name} transport`;
};

/** Derived extension-host transport variants from the generated FeatureCore profiles and BridgePolicy. */
const TransportVariants: Readonly<Record<string, TransportRow>> =
	Object.fromEntries(
		[...EvidenceByTransport.entries()]
			.sort((Left, Right) => Left[0].localeCompare(Right[0]))
			.map(([Name, Evidence]): [string, TransportRow] => [
				Name,

				{
					Name,

					Reason: ReasonOf(Name, Evidence),

					Supported: true,
				},
			]),
	);

export default TransportVariants;
