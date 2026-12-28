/**
 * # Cocoon/Test/Support/Observed/Interface/ObservedResult.ts: observed MainThread call result shape.
 *
 * @module Test/Support/Observed/Interface/ObservedResult
 */

export default interface ObservedResult {

	Pairs: Array<[string, string]>;

	ShapeEvents: number;

	MethodEvents: number;

	Shapes: string[];
}
