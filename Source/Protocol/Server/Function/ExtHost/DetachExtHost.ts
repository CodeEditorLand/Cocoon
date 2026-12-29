/**
 * # Cocoon/Source/Protocol/Server/Function/ExtHost/DetachExtHost.ts: clears the registered ext-host sink.
 *
 * @module Protocol/Server/Function/ExtHost/DetachExtHost
 */

import { ResetSuppressedExtHostHandles } from "../../../Ownership/ExtHostFrameOwnership.js";

import ResetRelayState from "../../../Relay/Function/Queue/ResetRelayState.js";

import ResetReplyRouting from "../../../Reply/Function/ResetReplyRouting.js";

import SetRendererRelayAvailable from "../../../Reply/Function/SetRendererRelayAvailable.js";

import type ExtHostSink from "../../Interface/ExtHostSink.js";

import State from "../../Value/State.js";

import { ResetSCMRelayState } from "../../Value/SCMRelayState.js";

import { ResetDocumentRelayReadiness } from "./DocumentRelayReadiness.js";

/**
 * Clears the registered ext-host sink (optionally only when it is `Sink`) and
 * drops frames still queued for that session; frames that arrive afterwards
 * are queued for the next ext-host session.
 */
export default (Sink?: ExtHostSink): void => {
	if (!Sink || State.ExtHost === Sink) {
		State.ExtHost = undefined;

		State.ExtHostReady = false;

		State.PendingExtHostFrames = [];

		State.PendingExtHostBytes = 0;

		ResetDocumentRelayReadiness();

		ResetSuppressedExtHostHandles();

		ResetReplyRouting();

		ResetSCMRelayState();

		SetRendererRelayAvailable(false);

		ResetRelayState();
	}
};
