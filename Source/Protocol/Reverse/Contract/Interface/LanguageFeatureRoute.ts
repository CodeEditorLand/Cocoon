/**
 * # Cocoon/Source/Protocol/Reverse/Contract/Interface/LanguageFeatureRoute.ts: LanguageFeatureRoute.
 *
 * @module Protocol/Reverse/Contract/Interface/LanguageFeatureRoute
 */

/** One language-feature reverse route: proxy method, shape and argument builder. */

export default interface LanguageFeatureRoute {

	readonly Shape?: string;

	readonly Proxy: string;

	readonly Build: (Args: any[], Method: string) => unknown[];

	readonly Finish?: (Result: any, Args?: any[]) => any;
}
