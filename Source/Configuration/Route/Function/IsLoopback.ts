/**
 * # Cocoon/Source/Configuration/Route/Function/IsLoopback.ts: whether a host is loopback.
 *
 * @module Configuration/Route/Function/IsLoopback
 */

/**
 * Whether a host is loopback: `localhost`, `[::1]`/`::1`, or an IPv4 dotted
 * quad in `127.0.0.0/8` (`127.0.0.1` included). A hostname that merely starts
 * with `127.` (for example `127.example.test`) is not loopback.
 */
export default (Host: string): boolean => {

	const Bare = Host.replace(/^\[|\]$/g, "").toLowerCase();

	return (
		Bare === "localhost" ||
		Bare === "::1" ||
		/^127(?:\.(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/.test(Bare)
	);
};
