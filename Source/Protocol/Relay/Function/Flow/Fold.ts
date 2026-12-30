/**
 * # Cocoon/Source/Protocol/Relay/Function/Flow/Fold: order-preserving merge of consecutive Relay parameters.
 *
 * @module Protocol/Relay/Function/Flow/Fold
 */

/**
 * Fold `Later` calls into `Base` for one wire method. The caller only folds
 * calls that were enqueued consecutively with the same coalescing key, so the
 * merged parameters have exactly the effect of applying each call in order.
 *
 * Falls back to the last call's parameters when a payload does not match the
 * shape the merge understands (the caller never sees a silently merged
 * partial payload).
 */

const IsPlainObject = (Value: any): boolean =>
	Value !== null && typeof Value === "object" && !Array.isArray(Value);

/**
 * Whether every payload can be folded without losing state. Callers check this
 * before folding so an unexpected shape stays its own frame instead of
 * collapsing the earlier calls into the fallback `Last`.
 */
export const CanFold = (WireMethod: string, Parameters: any): boolean => {

	const Args = Array.isArray(Parameters) ? Parameters : [];

	switch (WireMethod) {
		case "onDidChange": {
			const Resources = Args[1];

			return (
				Resources === null ||
				Resources === undefined ||
				Array.isArray(Resources)
			);
		}

		case "changeMany":
			return (
				Array.isArray(Args[1]) &&
				Args[1].every((Entry: any) => Array.isArray(Entry))
			);

		case "change":
			return true;

		case "$scm:spliceResourceStates":
			return Array.isArray(Args[1]);

		case "$scm:updateGroup":
			return IsPlainObject(Args[2]);

		case "$scm:updateSourceControl":
			return IsPlainObject(Args[1]);

		case "$scm:updateGroupLabel":
		case "$scm:setInputBoxValue":
		case "$scm:setInputBoxPlaceholder":
		case "$scm:setInputBoxEnablement":
		case "$scm:setInputBoxVisibility":
		case "$scm:showValidationMessage":
		case "$scm:setValidationProviderIsEnabled":
		case "$scm:onDidChangeArtifacts":
		case "$scm:onDidChangeHistoryProviderCurrentHistoryItemRefs":
		case "$scm:onDidChangeHistoryProviderHistoryItemRefs":
			return true;

		default:
			return false;
	}
};

export default (WireMethod: string, Base: any, Later: any[]): any => {

	const All = [Base, ...Later];

	const Last = All[All.length - 1];

	switch (WireMethod) {
		// `$onDidChange(handle, resources)`: a null resource list means "every
		// decoration for this provider changed" and supersedes any resource
		// list; two lists merge by concatenation (duplicates are idempotent
		// refreshes in Sky).
		case "onDidChange": {
			const Handle = Array.isArray(Base) ? Base[0] : undefined;

			let Resources: any =
				Array.isArray(Base) && Base[1] !== undefined ? Base[1] : null;

			if (Resources !== null && !Array.isArray(Resources)) return Last;

			for (let Index = 1; Index < All.length; Index += 1) {
				const Parameters = All[Index];

				const Next = Array.isArray(Parameters) ? Parameters[1] : null;

				if (Next === null || Next === undefined) {
					Resources = null;

					continue;
				}

				if (!Array.isArray(Next)) return Last;

				if (Resources !== null) Resources = Resources.concat(Next);
			}

			return [Handle, Resources];
		}

		// `$changeMany(owner, entries)`: entries are `[uriComponents, markers]`
		// pairs; a later entry for the same URI supersedes the earlier one.
		case "changeMany": {
			const Owner = Array.isArray(Base) ? Base[0] : undefined;

			const Merged = new Map<string, any>();

			const Order: string[] = [];

			for (const Parameters of All) {
				const Entries = Array.isArray(Parameters)

					? Parameters[1]
					: undefined;

				if (!Array.isArray(Entries)) return Last;

				for (const Entry of Entries) {
					if (!Array.isArray(Entry)) return Last;

					const Key = JSON.stringify(Entry[0] ?? null) ?? "null";

					if (!Merged.has(Key)) Order.push(Key);

					Merged.set(Key, Entry);
				}
			}

			return [Owner, Order.map((Key) => Merged.get(Key))];
		}

		// `$change(owner, uri, diagnostics)`: latest snapshot for the same URI
		// wins; the coalescing key pins owner and URI.
		case "change":
			return Last;

		// `$spliceResourceStates(scmHandle, splices)`: splices are applied in
		// array order, so concatenating the splice lists is exact.
		case "$scm:spliceResourceStates": {
			const Handle = Array.isArray(Base) ? Base[0] : undefined;

			const Merged: any[] = [];

			for (const Parameters of All) {
				const Splices = Array.isArray(Parameters)

					? Parameters[1]
					: undefined;

				if (!Array.isArray(Splices)) return Last;

				for (const Splice of Splices) Merged.push(Splice);
			}

			return [Handle, Merged];
		}

		// `$updateGroup(scmHandle, groupHandle, features)`: features is a
		// partial update; later keys override earlier ones.
		case "$scm:updateGroup": {
			const Handle = Array.isArray(Base) ? Base[0] : undefined;

			const Group = Array.isArray(Base) ? Base[1] : undefined;

			let Features: any = {};

			for (const Parameters of All) {
				const Next = Array.isArray(Parameters)

					? Parameters[2]
					: undefined;

				if (!Next || typeof Next !== "object" || Array.isArray(Next)) {
					return Last;
				}

				Features = { ...Features, ...Next };
			}

			return [Handle, Group, Features];
		}

		// `$updateSourceControl(handle, features)`: partial feature update.
		case "$scm:updateSourceControl": {
			const Handle = Array.isArray(Base) ? Base[0] : undefined;

			let Features: any = {};

			for (const Parameters of All) {
				const Next = Array.isArray(Parameters)

					? Parameters[1]
					: undefined;

				if (!Next || typeof Next !== "object" || Array.isArray(Next)) {
					return Last;
				}

				Features = { ...Features, ...Next };
			}

			return [Handle, Features];
		}

		// Label and input-box setters are last-writer-wins; the coalescing key
		// pins the target handle.
		case "$scm:updateGroupLabel":
		case "$scm:setInputBoxValue":
		case "$scm:setInputBoxPlaceholder":
		case "$scm:setInputBoxEnablement":
		case "$scm:setInputBoxVisibility":
		case "$scm:showValidationMessage":
		case "$scm:setValidationProviderIsEnabled":
		// Provider event snapshots (artifacts, history item refs) carry the
		// complete latest list/ref set; the last snapshot in the burst wins.
		case "$scm:onDidChangeArtifacts":
		case "$scm:onDidChangeHistoryProviderCurrentHistoryItemRefs":
		case "$scm:onDidChangeHistoryProviderHistoryItemRefs":
			return Last;

		default:
			return Last;
	}
};
