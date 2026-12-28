/**
 * # Cocoon/Source/Protocol/Server/Function/Stream/MessageOf.ts: maps a thrown value to a gRPC error message.
 *
 * @module Protocol/Server/Function/Stream/MessageOf
 */

/** Maps a thrown value to a gRPC error message. */
export default (Failure: unknown): string => {

	if (Failure instanceof Error) {
		return Failure.message;
	}

	return String(Failure);
};
