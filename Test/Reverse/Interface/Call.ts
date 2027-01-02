/**
 * # Cocoon/Test/Reverse/Interface/Call.ts: one recorded fake ExtHostContext proxy call.
 *
 * @module Test/Reverse/Interface/Call
 */

/** One recorded fake ExtHostContext proxy call. */
export default interface Call {
	Shape: string;

	Method: string;

	Args: any[];
}
