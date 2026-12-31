/**
 * # Cocoon/Source/Protocol/Server/Type/MountainNotificationHandler.ts: handler boundary for SendMountainNotification.
 *
 * @module Protocol/Server/Type/MountainNotificationHandler
 */

/** Handler boundary for `SendMountainNotification`. */
type TypeMountainNotificationHandler = (
	Method: string,

	Parameters: string,
) => Promise<void> | void;

export type { TypeMountainNotificationHandler as default };
