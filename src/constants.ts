import { getEnv } from '../shared.cjs'

import { compareNodeVersion, hasFlag } from './common.js'
import type { GlobalShim, ValueOf } from './types.js'

export const TsRunner = {
  // https://nodejs.org/docs/latest/api/typescript.html#type-stripping
  Node: 'node',
  // https://bun.sh/docs/typescript
  Bun: 'bun',
  // https://github.com/TypeStrong/ts-node
  TsNode: 'ts-node',
  // https://github.com/egoist/esbuild-register
  EsbuildRegister: 'esbuild-register',
  // https://github.com/folke/esbuild-runner
  EsbuildRunner: 'esbuild-runner',
  // https://github.com/oxc-project/oxc-node
  OXC: 'oxc',
  // https://github.com/swc-project/swc-node/tree/master/packages/register
  SWC: 'swc',
  // https://github.com/esbuild-kit/tsx
  TSX: 'tsx',
} as const

export type TsRunner = ValueOf<typeof TsRunner>

const SYNCKIT_EXEC_ARGV = getEnv('SYNCKIT_EXEC_ARGV') ?? ''
const SYNCKIT_GLOBAL_SHIMS = getEnv('SYNCKIT_GLOBAL_SHIMS')
const SYNCKIT_TIMEOUT = getEnv('SYNCKIT_TIMEOUT')
const SYNCKIT_TS_RUNNER = getEnv('SYNCKIT_TS_RUNNER')

// https://github.com/privatenumber/tsx/issues/354
export const TS_ESM_PARTIAL_SUPPORTED =
  // >=
  compareNodeVersion('16') >= 0 &&
  // <
  compareNodeVersion('18.19') < 0

// >=, `module.register` is required
export const MTS_SUPPORTED = compareNodeVersion('20.8') >= 0

// https://nodejs.org/api/module.html#moduleregisterspecifier-parenturl-options
export const MODULE_REGISTER_SUPPORTED =
  MTS_SUPPORTED ||
  // >=
  compareNodeVersion('18.19') >= 0

// https://nodejs.org/docs/latest-v22.x/api/typescript.html#type-stripping
export const STRIP_TYPES_NODE_VERSION = '22.6'

// https://nodejs.org/docs/latest-v23.x/api/typescript.html#modules-typescript
export const TRANSFORM_TYPES_NODE_VERSION = '22.7'

// https://nodejs.org/docs/latest-v22.x/api/process.html#processfeaturestypescript
export const FEATURE_TYPESCRIPT_NODE_VERSION = '22.10'

// https://nodejs.org/docs/latest-v23.x/api/typescript.html#type-stripping
export const DEFAULT_TYPES_NODE_VERSION = '23.6'

/**
 * Whether this Node strips types by default, so a worker needs no flag to run a `.ts` file.
 *
 * The 23.x line started with it in 23.6, and the 22.x line got the backport in 22.18.
 *
 * `process.features.typescript` isn't used, as it also depends on this process's CLI flags.
 * A worker doesn't get them, since it's started with its own `execArgv`.
 *
 * @see https://github.com/nodejs/node/blob/main/doc/changelogs/CHANGELOG_V22.md#22.18.0
 */
export const STRIP_TYPES_BY_DEFAULT =
  compareNodeVersion(DEFAULT_TYPES_NODE_VERSION) >= 0 ||
  (compareNodeVersion('22.18') >= 0 && compareNodeVersion('23') < 0)

export const STRIP_TYPES_FLAG = '--experimental-strip-types'
export const TRANSFORM_TYPES_FLAG = '--experimental-transform-types'
export const NO_STRIP_TYPES_FLAG = '--no-experimental-strip-types'

export const NO_STRIP_TYPES =
  // only consider `process.features.typescript` when `--no-experimental-strip-types` flag enabled
  hasFlag(NO_STRIP_TYPES_FLAG) && // >=
  (compareNodeVersion(FEATURE_TYPESCRIPT_NODE_VERSION) >= 0
    ? process.features.typescript === false
    : !hasFlag(STRIP_TYPES_FLAG) && !hasFlag(TRANSFORM_TYPES_FLAG))

export const DEFAULT_TIMEOUT = SYNCKIT_TIMEOUT ? +SYNCKIT_TIMEOUT : undefined

export const DEFAULT_EXEC_ARGV = SYNCKIT_EXEC_ARGV.split(',')

export const DEFAULT_TS_RUNNER = SYNCKIT_TS_RUNNER as TsRunner | undefined

export const DEFAULT_GLOBAL_SHIMS = ['1', 'true'].includes(
  SYNCKIT_GLOBAL_SHIMS!,
)

export const DEFAULT_GLOBAL_SHIMS_PRESET: GlobalShim[] = [
  {
    moduleName: 'node-fetch-native',
    globalName: 'fetch',
    // `require('node-fetch-native')` is the module namespace, not the function
    named: 'fetch',
  },
  {
    moduleName: 'node:perf_hooks',
    globalName: 'performance',
    named: 'performance',
  },
]

// `NODE_OPTIONS` is read where the preload can reach it too, in `shared.cjs`
export { NODE_OPTIONS } from '../shared.cjs'

export const IMPORT_FLAG = '--import'

export const REQUIRE_FLAG = '--require'

export const REQUIRE_ABBR_FLAG = '-r'

export const REQUIRE_FLAGS = new Set([REQUIRE_FLAG, REQUIRE_ABBR_FLAG])

export const LOADER_FLAG = '--loader'

export const EXPERIMENTAL_LOADER_FLAG = '--experimental-loader'

export const LOADER_FLAGS = new Set([LOADER_FLAG, EXPERIMENTAL_LOADER_FLAG])

// >=
export const IMPORT_FLAG_SUPPORTED = compareNodeVersion('20.6') >= 0
