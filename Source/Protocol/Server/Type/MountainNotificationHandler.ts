/**
 * # Cocoon/Source/Protocol/Server/Type/MountainNotificationHandler.ts: handler boundary for SendMountainNotification.
 *
 * @module Protocol/Server/Type/MountainNotificationHandler
 */

/** Handler boundary for `SendMountainNotification`. */
type Type = (
	Method: string,

	Parameters: string,
) => Promise<void> | void;

export type { Type as default };
