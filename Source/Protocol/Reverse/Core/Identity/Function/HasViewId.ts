/**
 * # Cocoon/Source/Protocol/Reverse/Core/Identity/Function/HasViewId.ts: HasViewId.
 *
 * @module Protocol/Reverse/Core/Identity/Function/HasViewId
 */

/** Whether a payload addresses a webview view (it carries `viewId`). */

export default (Payload: any): boolean => {
	const ViewId = Payload?.viewId;

	return (
		(typeof ViewId === "string" || typeof ViewId === "number") &&
		String(ViewId).length > 0
	);
};
