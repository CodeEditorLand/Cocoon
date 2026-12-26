/**
 * # Cocoon/Source/Protocol/Reverse/Contract/Interface/ReverseTaskMirror.ts: ReverseTaskMirror.
 *
 * @module Protocol/Reverse/Contract/Interface/ReverseTaskMirror
 */

// =========================================================================
// Defaults.
//
// Per-dispatcher mirrors for tasks, webviews and quick input; webview
// message buffer forwarding (base64/VSBuffer both ways); the graceful
// extension-host terminate path for `$shutdown` / `extensionHost.close` /
// `extensionHost.reload`; and the vanilla `$onMessage` alias. Appended after
// the EditorFlow registration so existing routes stay untouched.
// =========================================================================

/** Per-dispatcher task mirror (providers, fetched tasks, active executions). */

export default interface ReverseTaskMirror {

	/** Providers learned from payloads or Relay capture, keyed by handle. */
	readonly Providers: Map<number, { Handle: number; Type: string }>;

	/** Tasks learned from `$provideTasks` replies, keyed by task/execution id. */
	readonly Tasks: Map<string, any>;

	/** Executions started through the reverse task flow. */
	readonly Executions: Map<
		string,

		{
			Task: any;

			StartID: string;

			TerminalID: number;

			Phase: "Started" | "Ended";
		}

	>;

	/** Number of task DTOs captured from provider replies. */
	Fetched: number;
}
