/**
 * # Cocoon/Test/Reverse/Function/FileURI.ts: builds the expected file URI component record used by the Reverse bridge tests.
 *
 * @module Test/Reverse/Function/FileURI
 */

/** Build a file URI component record from a POSIX path. */
export default (Path: string) => ({
	authority: "",

	fragment: "",

	path: Path,

	query: "",

	scheme: "file",
});
