/**
 * # Cocoon/Test/Reverse/Function/RouteProxyOf.ts: reads a reverse route proxy selector or static proxy method.
 *
 * @module Test/Reverse/Function/RouteProxyOf
 */

/** Read a route's proxy selector or static proxy method. */
export default (Route: any, Payload: any): string => {
	return typeof Route?.Proxy === "function"
		? Route.Proxy(Payload)
		: String(Route?.Proxy);
};
