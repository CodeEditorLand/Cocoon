/**
 * # Cocoon/Source/Protocol/Relay/Function/Flow/Classify: coalescing key and retry-safety of one Relay call.
 *
 * @module Protocol/Relay/Function/Flow/Classify
 */

/**
 * The flow plan for one Relay call:
 *
 * - `Key`: identity of a pending call that a later call of the same wire
 *   method may be folded into, or `undefined` when the call must keep its own
 *   slot. Only the tail of the pending queue is ever folded into, so folding
 *   never reorders a call past an intervening request.
 * - `Retryable`: whether replaying the call after a transport reset is
 *   idempotent (full-state snapshots and unions) or would duplicate a
 *   sequence mutation (SCM splices and registration changes).
 */
interface FlowPlan {

	Key: string | undefined;

	Retryable: boolean;
}

const IDOf = (Value: any): string => {

	if (typeof Value === "number" || typeof Value === "string") {
		return String(Value);
	}

	if (Value && typeof Value === "object") {
		const Handle = Value.handle ?? Value.Handle;

		if (typeof Handle === "number" || typeof Handle === "string") {
			return String(Handle);
		}
	}

	try {
		return JSON.stringify(Value ?? null) ?? "null";
	} catch {
		return "unserialisable";
	}
};

/** Classify one Relay call for tail-coalescing and retry safety. */
export default (
	WireMethod: string,

	Surface: string,

	Parameters: any,
): FlowPlan => {

	const Args = Array.isArray(Parameters) ? Parameters : [];

	const Shape = String(Surface ?? "");

	switch (WireMethod) {
		// Decoration provider change: `$onDidChange(handle, resources)`.
		case "onDidChange":
			if (Shape.includes("MainThreadDecorations")) {
				return {
					Key: `decorations:${IDOf(Args[0])}`,

					Retryable: true,
				};
			}

			return { Key: undefined, Retryable: false };

		// Ext-host diagnostics collection: `$changeMany(owner, entries)` and
		// `$change(owner, uri, diagnostics)` are full upserts per URI.
		case "changeMany":
			if (Shape.includes("MainThreadDiagnostics")) {
				return {
					Key: `diagnostics:changeMany:${String(Args[0] ?? "")}`,

					Retryable: true,
				};
			}

			return { Key: undefined, Retryable: false };

		case "change":
			if (Shape.includes("MainThreadDiagnostics")) {
				return {
					Key: `diagnostics:change:${String(Args[0] ?? "")}:${IDOf(Args[1])}`,

					Retryable: true,
				};
			}

			return { Key: undefined, Retryable: false };

		// SCM splices are positional and order-sensitive: coalesce consecutive
		// splices for one provider but never replay them after a reset.
		case "$scm:spliceResourceStates":
			return { Key: `scm:splice:${IDOf(Args[0])}`, Retryable: false };

		case "$scm:updateGroup":
			return {
				Key: `scm:updateGroup:${IDOf(Args[0])}:${IDOf(Args[1])}`,

				Retryable: true,
			};

		case "$scm:updateGroupLabel":
			return {
				Key: `scm:updateGroupLabel:${IDOf(Args[0])}:${IDOf(Args[1])}`,

				Retryable: true,
			};

		case "$scm:setInputBoxValue":
		case "$scm:setInputBoxPlaceholder":
		case "$scm:setInputBoxEnablement":
		case "$scm:setInputBoxVisibility":
			return {
				Key: `scm:${WireMethod}:${IDOf(Args[0])}`,

				Retryable: true,
			};

		case "$scm:showValidationMessage":
		case "$scm:setValidationProviderIsEnabled":
		// Provider event snapshots are full latest-state values per provider.
		case "$scm:onDidChangeArtifacts":
		case "$scm:onDidChangeHistoryProviderCurrentHistoryItemRefs":
		case "$scm:onDidChangeHistoryProviderHistoryItemRefs":
			return {
				Key: `scm:${WireMethod}:${IDOf(Args[0])}`,

				Retryable: true,
			};

		case "$scm:updateSourceControl":
			return {
				Key: `scm:updateSourceControl:${IDOf(Args[0])}`,

				Retryable: true,
			};

		default:
			return { Key: undefined, Retryable: false };
	}
};
