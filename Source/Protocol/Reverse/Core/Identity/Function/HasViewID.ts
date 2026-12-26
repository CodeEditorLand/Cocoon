/**
 * # Cocoon/Source/Protocol/Reverse/Core/Identity/Function/HasViewID.ts: HasViewID.
 *
 * @module Protocol/Reverse/Core/Identity/Function/HasViewID
 */

/** Whether a payload addresses a webview view (it carries `viewId`). */

export default (Payload: any): boolean => {

	const ViewID = Payload?.viewId;

	return (
		(typeof ViewID === "string" || typeof ViewID === "number") &&
		String(ViewID).length > 0
	);
};
