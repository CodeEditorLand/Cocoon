/**
 * # Cocoon/Source/Protocol/Relay/Function/Method/RelayMethod.ts: wire method name for one `MainThread*Shape/$method` Relay call.
 *
 * @module Protocol/Relay/Function/Method/RelayMethod
 */

import Mapping from "../../Value/MethodTable.js";

import BareMethod from "./BareMethod.js";

import SurfaceName from "./SurfaceName.js";

/** Wire method name for one `MainThread*Shape/$method` Relay call. */
export default (Surface: string, Method: string): string => {

	const Shape = SurfaceName(Surface);

	const Mapped = Mapping.MethodTable[`${Shape}/${Method}`];

	if (Mapped !== undefined) return Mapped;

	if (Mapping.SCMSurfaces.has(Shape) && Method.startsWith("$")) {
		return `$scm:${BareMethod(Method)}`;
	}

	const Stripped = BareMethod(Method);

	if (Mapping.AmbiguousNames.has(Stripped)) return `${Shape}.${Stripped}`;

	return Stripped;
};
