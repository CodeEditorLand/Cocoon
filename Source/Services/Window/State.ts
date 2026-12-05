/**
 * @module Services/Window/State
 * @description
 * Window state management - plain mutable state, no Effect-TS Ref.
 */

import type { WindowStateConfig } from "./Types.js";

export interface WindowStateService {

	readonly getState: Promise<WindowStateConfig>;

	readonly setState: (state: WindowStateConfig) => Promise<WindowStateConfig>;

	readonly onStateChange: Promise<void>;
}

export const WindowStateService = Symbol<WindowStateService>(
	"Service/Window/State",
);

function makeWindowStateService(): WindowStateService {

	let _state: WindowStateConfig = { focused: true, active: true };

	return WindowStateService.of({
		get getState() {
			return Promise.resolve(_state);
		},

		setState: (newState: WindowStateConfig) => {
			_state = newState;

			return newState;
		},

		onStateChange: undefined,
	});
}

export const WindowStateLive = makeWindowStateService();

export const WindowStateLayer = makeWindowStateService();
