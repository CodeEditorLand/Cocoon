/**
 * # Cocoon/Source/Protocol/Server/Function/Stream/PortNumber.ts: parses the configured listen port.
 *
 * @module Protocol/Server/Function/Stream/PortNumber
 */

import { CocoonGRPC_DefaultPort } from "@codeeditorland/common/Generated/Endpoint.js";

/** Parses the configured listen port or throws on an invalid value. */
export default (): number => {
	const Raw = process.env["COCOON_GRPC_PORT"]?.trim();

	if (!Raw) {
		return CocoonGRPC_DefaultPort;
	}

	const Port = Number(Raw);

	if (!Number.isInteger(Port) || Port < 0 || Port > 65535) {
		throw new Error(`Cocoon:Server:Port:Invalid:${Raw}`);
	}

	return Port;
};
