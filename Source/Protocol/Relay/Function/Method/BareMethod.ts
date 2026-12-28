/**
 * # Cocoon/Source/Protocol/Relay/Function/Method/BareMethod.ts: strips the proxy `$` prefix from one method name.
 *
 * @module Protocol/Relay/Function/Method/BareMethod
 */

/** Strip the proxy `$` prefix from one method name. */
export default (Method: string): string => {

	return Method.startsWith("$") ? Method.slice(1) : Method;
};
