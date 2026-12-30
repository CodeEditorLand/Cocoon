/** Encode one length-prefixed stdio frame. */

import { LENGTH_PREFIX_HEADER_BYTES } from "@codeeditorland/common/Generated/TransportPolicy/Constants.js";

export default (Payload: Uint8Array): Buffer => {

	const Bytes = Buffer.from(Payload);

	const Header = Buffer.alloc(LENGTH_PREFIX_HEADER_BYTES);

	Header.writeUInt32BE(Bytes.length, 0);

	return Buffer.concat([Header, Bytes]);
};
