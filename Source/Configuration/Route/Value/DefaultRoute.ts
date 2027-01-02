/**
 * # Cocoon/Source/Configuration/Route/Value/DefaultRoute.ts: default route name.
 *
 * @module Configuration/Route/Value/DefaultRoute
 *
 * ## Contract
 *
 * - Default export `"Sidecar"`: the route name `RouteFromEnv` uses when
 *   neither `LandRoute` nor `LandProfile` names one.
 *
 * ## Limits
 *
 * - Constant string only; no runtime lookup.
 */

/** Default route when the environment names none. */
export default "Sidecar";
