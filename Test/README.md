# Cocoon test ownership (`Element/Cocoon/Test`)

Cocoon owns the extension-host TypeScript tests and their runner configuration.
Everything needed to run them already lives in this Element: the
`Test/**/*.test.ts` suites (extension-host runtime, protocol/reverse routes,
relay, handshake, tiles, variants, observed events, markers, OTLP bridge, ...),
the fixtures/support under `Test/Fixtures` and `Test/Support`, the Vitest
configuration in `Element/Cocoon/vitest.config.ts` (sequential `maxWorkers: 1`,
`include: ["Test/**/*.test.ts"]`, 15 s timeouts), and the owner-local scripts in
`Element/Cocoon/package.json`:

| Command (cwd `Element/Cocoon`) | Role                                                                                                                                                                                               |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm test` / `vitest --run`   | All extension-host TS tests under `Test/**/*.test.ts` (the default owner suite).                                                                                                                   |
| `pnpm run test:protocol`       | Focused protocol/reverse-route suite (`vitest --run Test/Protocol`).                                                                                                                               |
| `pnpm run smoke`               | `node Source/Smoke.mjs`: build Cocoon content variants, load-check outputs, run the R1/R2/R3/R4/R5/R10/R30/R31/R33 route smokes against the bundled `Main.js`, write `Target/receipts/Build.json`. |
| `pnpm run type-check`          | `tsc --noEmit -p tsconfig.check.json`.                                                                                                                                                             |
| `pnpm run gate`                | Explicit aggregate: `test && type-check && smoke` (never a lifecycle hook).                                                                                                                        |

Root aliases: `pnpm Test:Cocoon` (`pnpm --filter @codeeditorland/cocoon test`)
and the generic `pnpm Test` turbo run over `@codeeditorland/*` package `test`
scripts. None of these is a default build step: `pnpm install`/`prepublishOnly`
never run `test`, `test:protocol`, `smoke` or `gate`. The extension-host test
runner is an explicit opt-in program; a product build only compiles Cocoon and
never executes its tests.

## Boundaries / reuse

- The extension host is compiled by Rest; Cocoon tests consume the compiled
  artifacts and its own `Source/**` through Vitest aliases in
  `vitest.config.ts`. No shared runner from `Script/Test` is involved (that
  harness is for upstream VS Code tests staged by Rest and for the Mountain
  packaged-app smoke).
- In-app extension test execution (`vscode.tests` / `runTests`) is Mountain's
  `TestProvider`
  (`Element/Mountain/Configuration/Source/Environment/Runtime/TestProvider`)
  over the Cocoon extension host; it is not duplicated here.
- Sky's workbench harness self-test is owned by Sky
  (`Element/Sky/Source/Workbench/TestHarness/selftest.mjs`,
  `pnpm --filter @codeeditorland/sky run test:harness`); Wind's bridge tests
  stay in `Element/Wind/Test/**` with `vitest --run`.
