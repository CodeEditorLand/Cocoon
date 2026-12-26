/**
 * # Cocoon/Source/Configuration/Route/Function/IsLoopback.ts: whether a host is loopback.
 *
 * @module Configuration/Route/Function/IsLoopback
 */

/** Whether a host is loopback (`127.0.0.1`, `localhost`, `[::1]`, `::1`). */
export default (Host: string): boolean => {

	const Bare = Host.replace(/^\[|\]$/g, "").toLowerCase();

	return (
		Bare === "127.0.0.1" ||
		Bare === "localhost" ||
		Bare === "::1" ||
		Bare.startsWith("127.")
	);
};
