/**
 * # Cocoon/Test/MainThreadOwnership/Function/ResetOnAttachAndDetach.ts: test body proving the ext-host sink attach and detach reset the ownership state.
 *
 * @module Test/MainThreadOwnership/Function/ResetOnAttachAndDetach
 */

import { expect } from "vitest";

import AttachExtHost from "../../../Source/Protocol/Server/Function/ExtHost/AttachExtHost.js";

import DetachExtHost from "../../../Source/Protocol/Server/Function/ExtHost/DetachExtHost.js";

import State from "../../../Source/Protocol/Server/Value/State.js";

/** Assert attaching sets `State.ExtHost` to the sink and detaching clears it. */
export default (): void => {
	const Sink = { OnData: () => {} } as any;

	AttachExtHost(Sink);

	expect(State.ExtHost).toBe(Sink);

	DetachExtHost(Sink);

	expect(State.ExtHost).toBeUndefined();
};
