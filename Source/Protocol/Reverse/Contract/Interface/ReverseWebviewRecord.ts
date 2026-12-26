/**
 * # Cocoon/Source/Protocol/Reverse/Contract/Interface/ReverseWebviewRecord.ts: ReverseWebviewRecord.
 *
 * @module Protocol/Reverse/Contract/Interface/ReverseWebviewRecord
 */

/** One mirrored webview panel or view. */

export default interface ReverseWebviewRecord {

	readonly Handle: string | number;

	readonly Kind: "panel" | "view";

	ViewID?: string;

	ViewType?: string;

	Title?: string;

	State?: any;

	Visible: boolean;

	Active: boolean;

	Position: number;

	Disposed: boolean;

	Messages: number;
}
