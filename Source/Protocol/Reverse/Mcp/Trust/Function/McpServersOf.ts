/**
 * # Cocoon/Source/Protocol/Reverse/Mcp/Trust/Function/McpServersOf.ts: McpServersOf.
 *
 * @module Protocol/Reverse/Mcp/Trust/Function/McpServersOf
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
