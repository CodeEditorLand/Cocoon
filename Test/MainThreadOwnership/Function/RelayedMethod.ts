/**
 * # Cocoon/Test/MainThreadOwnership/Function/RelayedMethod.ts: decodes the relayed method name from one `extensionHostMessage` payload.
 *
 * @module Test/MainThreadOwnership/Function/RelayedMethod
 */

/** Decodes the method name embedded in one relayed ext-host frame payload. */
export default (Parameter: Buffer): string => {
	const Bytes = Uint8Array.from(JSON.parse(Parameter.toString("utf8")).data);

	return new TextDecoder().decode(Bytes.subarray(7, 7 + (Bytes[6] ?? 0)));
};
