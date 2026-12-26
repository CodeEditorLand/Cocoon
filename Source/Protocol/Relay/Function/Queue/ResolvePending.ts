/**
 * # Cocoon/Source/Protocol/Relay/Function/Queue/ResolvePending.ts: resolves one pending one-shot promise.
 *
 * @module Protocol/Relay/Function/Queue/ResolvePending
 */

/** Resolve one pending one-shot promise (`false` when unknown). */
export default (
	Pending: Map<number, (Value: any) => void>,

	Key: number,

	Value: any,
): boolean => {

	const Resolve = Pending.get(Key);

	if (!Resolve) return false;

	Pending.delete(Key);

	Resolve(Value);

	return true;
};
