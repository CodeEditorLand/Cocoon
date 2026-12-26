/**
 * # Cocoon/Source/Bootstrap/Implementation/Cocoon/Lifecycle/Function/TerminateChild.ts: kills a child after the budget.
 *
 * @module Bootstrap/Cocoon/Lifecycle/Function/TerminateChild
 */

import TerminationBudgetMs from "../Value/TerminationBudgetMs.js";

/** Kills `Child` after the termination budget unless it exits first. */
export default (
	Child: {
		once(Event: string, Listener: () => void): void;

		kill(Signal?: NodeJS.Signals | number): boolean | void;
	},

	BudgetMs: number = TerminationBudgetMs,
): (() => void) => {

	const Timer = setTimeout(() => {
		try {
			Child.kill("SIGKILL");
		} catch {}
	}, BudgetMs);

	Timer.unref?.();

	const Clear = (): void => {
		clearTimeout(Timer);
	};

	Child.once("exit", Clear);

	return Clear;
};
