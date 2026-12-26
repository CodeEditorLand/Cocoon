/**
 * # Cocoon/Source/Protocol/InitData/Function/Lifecycle/CreateInitDataLifecycle.ts: creates a lifecycle at `InitDataBuilt`.
 *
 * @module Protocol/InitData/Function/Lifecycle/CreateInitDataLifecycle
 */

import type InitDataLifecycle from "../../Interface/InitDataLifecycle.js";

import type InitDataPhase from "../../Type/InitDataPhase.js";

/** Creates a lifecycle at `InitDataBuilt`. */
export default (): InitDataLifecycle => {

	let Phase: InitDataPhase = "InitDataBuilt";

	const Transitions: InitDataPhase[] = [Phase];

	const Next: Readonly<Record<InitDataPhase, InitDataPhase | null>> = {
		Delivered: null,

		InitDataBuilt: "LanguageResolved",

		LanguageResolved: "UriSchemeResolved",

		UriSchemeResolved: "Delivered",
	};

	return {
		Advance: () => {
			const Following = Next[Phase];

			if (Following === null) {
				throw new Error(`Cocoon:InitData:InvalidTransition:${Phase}`);
			}

			Phase = Following;

			Transitions.push(Phase);

			return Phase;
		},

		Phase: () => Phase,

		Transitions: () => Transitions,
	};
};
