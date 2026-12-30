/**
 * # Cocoon/Source/Protocol/ReverseDefaults/Function/TransitionLifecycle.ts: moves the lifecycle cell to the next legal state.
 *
 * @module Protocol/ReverseDefaults/Function/TransitionLifecycle
 */

import { SystemClock } from "@codeeditorland/common/Target/Function/Clock.js";

import type ExtensionHostLifecycleState from "../Type/ExtensionHostLifecycleState.js";

import LifecycleTransitions from "../Value/LifecycleTransitions.js";

import State from "../Value/State.js";

/** Moves the lifecycle cell to `Next` when the transition is legal. */
export default (Next: ExtensionHostLifecycleState): boolean => {
	const Current = State.LifecycleCell.State;

	if (Current === Next) return true;

	if (!(LifecycleTransitions[Current] ?? []).includes(Next)) {
		console.warn(
			`[cocoon] ext-host lifecycle: refused ${Current} -> ${Next}`,
		);

		return false;
	}

	State.LifecycleCell.Previous = Current;

	State.LifecycleCell.State = Next;

	State.LifecycleCell.Since = SystemClock.WallMillis();

	State.LifecycleCell.Transitions += 1;

	return true;
};
