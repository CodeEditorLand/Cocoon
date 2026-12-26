/**
 * # Cocoon/Source/Protocol/Reverse/QuickInput/Function/QuickInputSessionOf.ts: QuickInputSessionOf.
 *
 * @module Protocol/Reverse/QuickInput/Function/QuickInputSessionOf
 */

import type ReverseQuickInputSession from "../../Contract/Interface/ReverseQuickInputSession.js";

import type ReverseState from "../../Contract/Interface/ReverseState.js";

/** Returns (creating on first use) a quick-input session mirror entry. */

export default (
	State: ReverseState,

	SessionID: number,
): ReverseQuickInputSession => {

	const Key = String(SessionID);

	let Session = State.QuickInput.Sessions.get(Key);

	if (!Session) {
		Session = {
			ActiveHandles: [],

			Hidden: false,

			SelectedHandles: [],

			SessionID,

			Value: "",

			Visible: true,
		};

		State.QuickInput.Sessions.set(Key, Session);
	}

	return Session;
};
