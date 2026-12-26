/**
 * # Cocoon/Source/Protocol/MainContext/Interface/Classification.ts: classification of one MainContext method.
 *
 * @module Protocol/MainContext/Interface/Classification
 */

import type Kind from "../Type/Kind.js";

/** Classification of one `MainContext` method. */
export default interface Classification {

	readonly Surface: string;

	readonly Method: string;

	readonly Kind: Kind;

	readonly Reason: string;

	readonly Evidence: string;
}
