/**
 * # Cocoon/Source/Protocol/Server/Function/Notification/EncodeExtHostMessagePayload.ts: encodes one raw ext-host frame as the `{ "data": number[] }` relay payload.
 *
 * @module Protocol/Server/Function/Notification/EncodeExtHostMessagePayload
 *
 * ## Contract
 *
 * - `EncodeExtHostMessagePayload(Bytes)` writes the `{ "data": number[] }` JSON
 *   payload bytes directly, byte-identical to
 *   `JSON.stringify({ data: Array.from(Bytes) })` without allocating the
 *   intermediate number array or JSON string.
 */

const PayloadPrefix = Buffer.from('{"data":[', "ascii");

const PayloadSuffix = Buffer.from("]}", "ascii");

/** Encodes the ext-host frame bytes as the `{ "data": number[] }` JSON payload. */
export default (Bytes: Uint8Array): Buffer => {
	const Output = Buffer.allocUnsafe(
		PayloadPrefix.length + Bytes.length * 4 + PayloadSuffix.length,
	);

	let Offset = PayloadPrefix.copy(Output, 0);

	for (let Index = 0; Index < Bytes.length; Index += 1) {
		if (Index > 0) Output[Offset++] = 0x2c;

		const Value = Bytes[Index]!;

		if (Value >= 100) {
			Output[Offset++] = 0x30 + Math.floor(Value / 100);
		}

		if (Value >= 10) {
			Output[Offset++] = 0x30 + Math.floor((Value % 100) / 10);
		}

		Output[Offset++] = 0x30 + (Value % 10);
	}

	Offset += PayloadSuffix.copy(Output, Offset);

	return Output.subarray(0, Offset);
};
