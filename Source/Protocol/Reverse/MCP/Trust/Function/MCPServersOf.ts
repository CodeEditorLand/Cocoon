/**
 * # Cocoon/Source/Protocol/Reverse/MCP/Trust/Function/MCPServersOf.ts: MCPServersOf.
 *
 * @module Protocol/Reverse/MCP/Trust/Function/MCPServersOf
 */

/** Normalizes an MCP definition payload to its `servers` array. */

export default (Payload: any): any[] => {

	if (Array.isArray(Payload)) return Payload;

	if (
		Payload &&
		typeof Payload === "object" &&
		Array.isArray(Payload.servers)
	) {
		return Payload.servers;
	}

	return [];
};
