/**
 * # Cocoon/Source/Protocol/Reverse/Core/Dispatch/Function/PanelPosition.ts: PanelPosition.
 *
 * @module Protocol/Reverse/Core/Dispatch/Function/PanelPosition
 */

/** Computes the 0-based `EditorGroupColumn` for a panel view state. */

export default (Payload: any): number => {

	if (typeof Payload?.position === "number" && Payload.position >= 0) {
		return Payload.position;
	}

	if (typeof Payload?.viewColumn === "number" && Payload.viewColumn >= 1) {
		return Payload.viewColumn - 1;
	}

	return 0;
};
