/**
 * # Cocoon/Source/Protocol/Drive/Function/ExtensionKey.ts: key used to compare extension descriptions.
 *
 * @module Protocol/Drive/Function/ExtensionKey
 */

/** Key used to compare extension descriptions across snapshots. */
export default (Extension: any): string => {

	return String(
		Extension?.identifier?.id ??
			Extension?.id ??
			Extension?.name ??
			Extension?.value ??
			JSON.stringify(Extension),
	);
};
