/**
 * # Cocoon/Source/Protocol/Relay/Function/Method/RelayMethod.ts: wire method name for one `MainThread*Shape/$method` Relay call.
 *
 * @module Protocol/Relay/Function/Method/RelayMethod
 */

import BareMethod from "./BareMethod.js";

import SurfaceName from "./SurfaceName.js";

import {
	MainThreadAmbiguousNames,
	MainThreadMethodTable,
	MainThreadSCMSurfaces,
} from "../../../Generated/MainThreadProtocol.js";

/** Wire method name for one `MainThread*Shape/$method` Relay call. */
export default (Surface: string, Method: string): string => {

	const Shape = SurfaceName(Surface);

	const Mapped = MainThreadMethodTable[`${Shape}/${Method}`];

	if (Mapped !== undefined) return Mapped;

	if (MainThreadSCMSurfaces.includes(Shape) && Method.startsWith("$")) {
		return `$scm:${BareMethod(Method)}`;
	}

	const Stripped = BareMethod(Method);

	if (MainThreadAmbiguousNames.includes(Stripped))

		return `${Shape}.${Stripped}`;

	return Stripped;
};
