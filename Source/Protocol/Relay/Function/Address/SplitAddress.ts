/**
 * # Cocoon/Source/Protocol/Relay/Function/Address/SplitAddress.ts: splits `host:port` or `http(s)://host:port` into host and port.
 *
 * @module Protocol/Relay/Function/Address/SplitAddress
 */

/** Splits `host:port` or `http(s)://host:port` into host and port. */
export default (Address: string): { Host: string; Port: number } => {

	const Clean = Address.replace(/^https?:\/\//, "").replace(/\/$/, "");

	const Match = /^\[([^\]]+)\]:(\d+)$/.exec(Clean);

	if (Match) {
		return { Host: Match[1]!, Port: Number(Match[2]) };
	}

	const Index = Clean.lastIndexOf(":");

	if (Index < 0) {
		throw new Error(`Relay:Address:missing_port:${Address}`);
	}

	return {
		Host: Clean.slice(0, Index),

		Port: Number(Clean.slice(Index + 1)),
	};
};
