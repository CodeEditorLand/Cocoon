/**
 * # Cocoon/Source/Bridge/ModelProvider/Function/CreateModelEndpointCall.ts: the typed `languageModelEndpoint:*` wire caller for the model-endpoint provider
 *
 * @module Bridge/ModelProvider/Function/CreateModelEndpointCall
 *
 * ## Contract
 *
 * - `CreateModelEndpointCall(Invoke)`: returns the typed
 *   `LanguageModelEndpointCall` the provider contract needs
 *   (`Describe` -> `languageModelEndpoint:describe`, `Complete` ->
 *   `languageModelEndpoint:complete`). `Invoke(Command, Arguments)` is the
 *   host invoke seam the caller supplies: the Tauri `MountainIPCInvoke`
 *   path (`{ method, params: [Argument] }`), the `__LAND_HOST__` bridge or the
 *   Node/WebSocket tier, selected by the caller's route capability row.
 * - `Describe()` answers the `LanguageModelEndpointDescription` row; a
 *   non-configured answer (`{ configured: false, reason }`) is the honest
 *   unavailable state and never a fabricated model.
 * - `Complete(Request)` sends one `{ model, messages, maxTokens? }` payload
 *   and answers the `LanguageModelEndpointAnswer` row; a host refusal is
 *   thrown with the typed reason.
 * - `MUST` keep the wire names identical to the Common
 *   `Workbench::IPC::Channel::Route::LanguageModelEndpointDescribe` /
 *   `LanguageModelEndpointComplete` rows
 *   (`languageModelEndpoint:describe`, `languageModelEndpoint:complete`).
 * - `MUST NOT` own chat UI, session state or model execution: Mountain's
 *   `LanguageModelEndpoint` handler and the stock workbench provider
 *   registry own them.
 *
 * ## Limits
 *
 * - One-shot `describe`/`complete` calls only: no streaming deltas, tool
 *   call round handling, embeddings, multimodal parts or cancellation token
 *   forwarding yet (recorded follow-ups).
 * - No transport of its own: the caller's `Invoke` reaches Mountain through
 *   the route-selected tier (Tauri IPC, bridge invoke or Node/WebSocket).
 * - Does not retry, cache or default the endpoint: an unconfigured endpoint
 *   answers `configured: false`.
 */

import type {
	LanguageModelEndpointAnswer,
	LanguageModelEndpointCall,
	LanguageModelEndpointDescription,
	LanguageModelEndpointRequest,
} from "./CreateModelEndpointProvider.js";

/** The host invoke seam: one `MountainIPCInvoke` call. */
export type ModelEndpointInvoke = (
	Command: string,

	Arguments?: Record<string, unknown>,
) => Promise<unknown>;

/** The two wire names the Common `Channel` rows own. */
export const DescribeCommand = "languageModelEndpoint:describe";

/** The `languageModelEndpoint:complete` wire name. */
export const CompleteCommand = "languageModelEndpoint:complete";

/** Creates the typed `languageModelEndpoint` wire caller over one host invoke. */
export default function CreateModelEndpointCall(
	Invoke: ModelEndpointInvoke,
): LanguageModelEndpointCall {
	return {
		Complete: async (
			Request: LanguageModelEndpointRequest,
		): Promise<LanguageModelEndpointAnswer> => {
			const Answer = await Invoke(CompleteCommand, {
				method: CompleteCommand,

				params: [Request],
			});

			if (
				!Answer ||
				typeof Answer !== "object" ||
				typeof (Answer as { content?: unknown }).content !== "string"
			) {
				throw new Error(
					"languageModelEndpoint:complete returned no content",
				);
			}

			return Answer as LanguageModelEndpointAnswer;
		},

		Describe: async (): Promise<LanguageModelEndpointDescription> => {
			const Answer = await Invoke(DescribeCommand, {
				method: DescribeCommand,

				params: [],
			});

			if (
				!Answer ||
				typeof Answer !== "object" ||
				typeof (Answer as { configured?: unknown }).configured !==
					"boolean"
			) {
				throw new Error(
					"languageModelEndpoint:describe returned no configured row",
				);
			}

			return Answer as LanguageModelEndpointDescription;
		},
	};
}
