/**
 * # Cocoon/Source/Protocol/Reverse/Window/Function/WindowFlagOf.ts: WindowFlagOf.
 *
 * @module Protocol/Reverse/Window/Function/WindowFlagOf
 */

// ===== End notebook serializer save and two-way callbacks =====

// ===== Window focus/active state routes =====
//
// ## Contract
//
// - `$onDidChangeWindowFocus` / `ExtHostWindow$onDidChangeWindowFocus`
//   (notification) -> `ExtHostWindow.$onDidChangeWindowFocus(value: boolean)`.
// - `$onDidChangeWindowActive` / `ExtHostWindow$onDidChangeWindowActive`
//   (notification) -> `ExtHostWindow.$onDidChangeWindowActive(value: boolean)`.
// - Signatures are verified against the compiled `extHostWindow.js`
//   (`$onDidChangeWindowFocus(value)` / `$onDidChangeWindowActive(value)` call
//   `onDidChangeWindowProperty` for `focused` / `active`) and the compiled
//   `mainThreadWindow.js` callers (`hostService.onDidChangeFocus` ->
//   `$onDidChangeWindowFocus`, `userActivityService.onDidChangeIsActive` ->
//   `$onDidChangeWindowActive`).
// - Each payload accepts a bare boolean, `[value]` or a named object
//   (`{ focused }` / `{ active }`, also `value`, `isFocused`, `isActive`);
//   non-boolean strings/numbers are coerced, anything else is `false`.
// - Mountain `Binary/Main/AppLifecycle/Close.rs` sends both notifications from
//   the main window's Tauri `WindowEvent::Focused`: the workspace
//   `WindowStateDTO` is updated (`IsFocused`, with `IsActive` derived from it)
//   and each notification is sent only when its flag changed. State machine:
//   Focused -> Active/Inactive -> Notified. `$getInitialState` (Cocoon
//   `Protocol/MainContext` -> Mountain `WindowUI.rs` `getInitialState`) reads
//   the same recorded state.
//
// ## Limits
//
// - Only the main window is tracked; Tauri's `Focused` is the only signal, so
//   `active` mirrors `focused` and occlusion/minimize or auxiliary-window focus
//   changes are not reported.
// - A notification is dropped when Cocoon is disconnected; the ext host reads
//   the current state through `$getInitialState` when it connects.

/** Normalizes one window focus/active boolean payload. */

export default (Payload: any, Key: string): boolean => {

	const Raw = Array.isArray(Payload)

		? Payload[0]
		: Payload && typeof Payload === "object"
			? (Payload[Key] ??
				Payload[Key === "focused" ? "isFocused" : "isActive"] ??
				Payload.value)

			: Payload;

	if (typeof Raw === "boolean") return Raw;

	if (typeof Raw === "string") return Raw === "true";

	if (typeof Raw === "number") return Raw !== 0;

	return false;
};
