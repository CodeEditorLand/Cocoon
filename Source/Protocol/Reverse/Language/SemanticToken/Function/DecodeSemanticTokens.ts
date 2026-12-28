/**
 * # Cocoon/Source/Protocol/Reverse/Language/SemanticToken/Function/DecodeSemanticTokens.ts: DecodeSemanticTokens.
 *
 * @module Protocol/Reverse/Language/SemanticToken/Function/DecodeSemanticTokens
 */

import SemanticTokenBytes from "./SemanticTokenBytes.js";

/** Decodes the vanilla little-endian `encodeSemanticTokensDto` payload. */

export default (Value: any): any => {

	const Bytes = SemanticTokenBytes(Value);

	if (!Bytes) return Value ?? null;

	if (Bytes.byteLength < 8) return null;

	try {
		const View = new DataView(
			Bytes.buffer,

			Bytes.byteOffset,

			Bytes.byteLength,
		);

		let Offset = 0;

		const Read = (): number => {
			const Word = View.getUint32(Offset, true);

			Offset += 4;

			return Word;
		};

		const ID = Read();

		const Kind = Read();

		if (Kind === 1) {
			const Length = Read();

			const Data: number[] = [];

			for (let Index = 0; Index < Length; Index++) Data.push(Read());

			return { data: Data, id: ID, type: "full" };
		}

		if (Kind === 2) {
			const Count = Read();

			const Deltas: any[] = [];

			for (let Index = 0; Index < Count; Index++) {
				const Start = Read();

				const DeleteCount = Read();

				const Length = Read();

				const Data: number[] = [];

				for (let Item = 0; Item < Length; Item++) Data.push(Read());

				Deltas.push({
					data: Length > 0 ? Data : undefined,

					deleteCount: DeleteCount,

					start: Start,
				});
			}

			return { deltas: Deltas, id: ID, type: "delta" };
		}

		return null;
	} catch {
		return null;
	}
};
