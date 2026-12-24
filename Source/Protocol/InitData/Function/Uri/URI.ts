/**
 * # Cocoon/Source/Protocol/InitData/Function/Uri/URI.ts: `file` URI component record.
 *
 * @module Protocol/InitData/Function/Uri/URI
 */

/** `file` URI component record. */
export default (Value: string): Record<string, string> => {
	return {
		authority: "",

		fragment: "",

		path: Value,

		query: "",

		scheme: "file",
	};
};
