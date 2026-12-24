/**
 * # Cocoon/Source/Protocol/Reverse/Contract/Interface/ReverseQuickInputSession.ts: ReverseQuickInputSession.
 *
 * @module Protocol/Reverse/Contract/Interface/ReverseQuickInputSession
 */

/** One mirrored quick-input session. */

export default interface ReverseQuickInputSession {
	readonly SessionId: number;

	Visible: boolean;

	Hidden: boolean;

	Value: string;

	ActiveHandles: number[];

	SelectedHandles: number[];
}
