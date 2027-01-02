/**
 * # Cocoon/Test/Reverse/Function/ShapeOf.ts: reads a reverse route shape selector or static shape.
 *
 * @module Test/Reverse/Function/ShapeOf
 */

/** Read a route's shape selector or static shape. */
export default (Route: any, Payload: any): string => {
	return typeof Route?.Shape === "function"
		? Route.Shape(Payload)
		: String(Route?.Shape);
};
