/**
 * # Cocoon/Source/Protocol/Relay/Function/Capture/RegisterShowTextDocumentResolver.ts: registers the editor-id resolver used for `showTextDocument` replies.
 *
 * @module Protocol/Relay/Function/Capture/RegisterShowTextDocumentResolver
 */

import type ShowTextDocumentResolver from "../../Type/ShowTextDocumentResolver.js";

import State from "../../Value/State.js";

/** Registers the editor-id resolver used for `showTextDocument` replies. */
export default (Resolver: ShowTextDocumentResolver): void => {

	State.ShowTextDocumentResolver = Resolver;
};
