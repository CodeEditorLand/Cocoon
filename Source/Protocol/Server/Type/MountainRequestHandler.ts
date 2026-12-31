/**
 * # Cocoon/Source/Protocol/Server/Type/MountainRequestHandler.ts: handler boundary for ProcessMountainRequest.
 *
 * @module Protocol/Server/Type/MountainRequestHandler
 */

import type MountainRequestCancellationToken from "../Interface/MountainRequestCancellationToken.js";

/** Handler boundary for `ProcessMountainRequest` (returns `Result` JSON text). */
type TypeMountainRequestHandler = (
	Method: string,

	Parameters: string,

	Token?: MountainRequestCancellationToken,
) => Promise<string>;

export type { TypeMountainRequestHandler as default };
