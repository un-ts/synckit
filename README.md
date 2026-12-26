# synckit

[![GitHub Actions Workflow Status](https://img.shields.io/github/actions/workflow/status/un-ts/synckit/ci.yml?branch=main)](https://github.com/un-ts/synckit/actions/workflows/ci.yml?query=branch%3Amain)
[![Codecov](https://img.shields.io/codecov/c/github/un-ts/synckit.svg)](https://codecov.io/gh/un-ts/synckit)
[![type-coverage](https://img.shields.io/badge/dynamic/json.svg?label=type-coverage&prefix=%E2%89%A5&suffix=%&query=$.typeCoverage.atLeast&uri=https%3A%2F%2Fraw.githubusercontent.com%2Fun-ts%2Fsynckit%2Fmain%2Fpackage.json)](https://github.com/plantain-00/type-coverage)
[![CodeRabbit Pull Request Reviews](https://img.shields.io/coderabbit/prs/github/un-ts/synckit)](https://coderabbit.ai)
[![npm](https://img.shields.io/npm/v/synckit.svg)](https://www.npmjs.com/package/synckit)
[![GitHub Release](https://img.shields.io/github/release/un-ts/synckit)](https://github.com/un-ts/synckit/releases)

[![Conventional Commits](https://img.shields.io/badge/conventional%20commits-1.0.0-yellow.svg)](https://conventionalcommits.org)
[![Renovate enabled](https://img.shields.io/badge/renovate-enabled-brightgreen.svg)](https://renovatebot.com)
[![JavaScript Style Guide](https://img.shields.io/badge/code_style-standard-brightgreen.svg)](https://standardjs.com)
[![Code Style: Prettier](https://img.shields.io/badge/code_style-prettier-ff69b4.svg)](https://github.com/prettier/prettier)
[![changesets](https://img.shields.io/badge/maintained%20with-changesets-176de3.svg)](https://github.com/changesets/changesets)

Perform async work synchronously in Node.js/Bun using `worker_threads` with first-class TypeScript and Yarn P'n'P support.

## TOC <!-- omit in toc -->

- [Usage](#usage)
  - [Install](#install)
  - [API](#api)
  - [Options](#options)
  - [Envs](#envs)
  - [TypeScript](#typescript)
    - [`node` (Default, Node 22.6+)](#node-default-node-226)
    - [`bun` (Default, Bun)](#bun-default-bun)
    - [`ts-node` (Default)](#ts-node-default)
    - [`esbuild-register`](#esbuild-register)
    - [`esbuild-runner`](#esbuild-runner)
    - [`oxc`](#oxc)
    - [`swc`](#swc)
    - [`tsx`](#tsx)
- [Benchmark](#benchmark)
- [Sponsors](#sponsors)
- [Backers](#backers)
- [Who are using `synckit`](#who-are-using-synckit)
- [Acknowledgements](#acknowledgements)
- [Changelog](#changelog)
- [License](#license)

## Usage

### Install

```sh
# yarn
yarn add synckit

# npm
npm i synckit
```

### API

```js
// runner.js
import { createSyncFn } from 'synckit'

// the worker path must be absolute
const syncFn = createSyncFn(require.resolve('./worker'), {
  tsRunner: 'tsx', // optional, can be `'node' | 'ts-node' | 'esbuild-register' | 'esbuild-runner' | 'tsx'`
})

// do whatever you want, you will get the result synchronously!
const result = syncFn(...args)
```

```js
// worker.js
import { runAsWorker } from 'synckit'

runAsWorker(async (...args) => {
  // do expensive work
  return result
})
```

You must make sure, the `result` is serializable by [`Structured Clone Algorithm`](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Structured_clone_algorithm)

### Options

1. `execArgv` same as env `SYNCKIT_EXEC_ARGV`
2. `timeout` same as env `SYNCKIT_TIMEOUT`
3. `transferList`: Please refer Node.js [`worker_threads`](https://nodejs.org/api/worker_threads.html#:~:text=Default%3A%20true.-,transferList,-%3CObject%5B%5D%3E%20If) documentation
4. `tsRunner` same as env `SYNCKIT_TS_RUNNER`

### Envs

1. `SYNCKIT_EXEC_ARGV`: List of node CLI options passed to the worker, split with comma `,`. (default as `[]`), see also [`node` docs](https://nodejs.org/api/worker_threads.html)
2. `SYNCKIT_TIMEOUT`: `timeout` for performing the async job (no default)
3. `SYNCKIT_TS_RUNNER`: Which TypeScript runner to be used, it could be very useful for development, could be `'node' | 'ts-node' | 'esbuild-register' | 'esbuild-runner' | 'oxc' | 'swc' | 'tsx'`, `node` or `ts-node` will be used by default accordingly, make sure you have installed them already

### TypeScript

#### `node` (Default, Node 22.6+)

On recent `Node` versions, you may select this runner to execute your worker file (a `.ts` file) in the native runtime.

As of `Node` v22.18 and v23.6, type stripping is enabled by default. On earlier supported versions, use the `--experimental-strip-types` flag. Visit the [documentation](https://nodejs.org/docs/latest/api/typescript.html#type-stripping) to learn more.

Type stripping alone doesn't support [TypeScript features that need code generation](https://nodejs.org/docs/latest/api/typescript.html#typescript-features), like enums or parameter properties. To use them in a worker, add `--experimental-transform-types` to `execArgv` where supported (Node 22.7 through 25.x; Node 26 removed the flag). When type stripping isn't the default and `execArgv` has neither `--experimental-strip-types` nor `--experimental-transform-types`, `synckit` adds the supported flag automatically.

When `synckit` detects a supported `Node` version, it will execute the worker file with the `node` runner by default. You can disable this behavior by setting `--no-strip-types` where Node supports the stable flag, or `--no-experimental-strip-types` on earlier versions, via `NODE_OPTIONS` env or cli arg.

#### `bun` (Default, Bun)

[`Bun`](https://bun.sh/docs/typescript) supports `TypeScript` natively.

When `synckit` detects the process to be running with `Bun`, it will execute the worker file with the `bun` runner by default.

In this case, `synckit` doesn't do anything to the worker itself, it just passes through the worker directly.

#### `ts-node` (Default)

Prior to Node v22.6, you may want to use `ts-node` to execute your worker file (a `.ts` file).

If you want to use a custom tsconfig as project instead of default `tsconfig.json`, use `TS_NODE_PROJECT` env. Please view [ts-node](https://github.com/TypeStrong/ts-node#tsconfig) for more details.

If you want to integrate with [tsconfig-paths](https://www.npmjs.com/package/tsconfig-paths), please view [ts-node](https://github.com/TypeStrong/ts-node#paths-and-baseurl) for more details.

#### `esbuild-register`

Please view [`esbuild-register`][] for its document

#### `esbuild-runner`

Please view [`esbuild-runner`][] for its document

#### `oxc`

Please view [`@oxc-node/core`][] for its document

#### `swc`

Please view [`@swc-node/register`][] for its document

#### `tsx`

Please view [`tsx`][] for its document

## Benchmark

The following are the benchmark results of `synckit` against other libraries with Node.js v26.15.1 on my personal MacBook Pro with 64G M1 Max:

```sh
# cjs
┌───────────┬───────────┬──────────────┬───────────────────┬────────────┬────────────────┬───────────────────┬────────────────────────┬───────────┬────────────────┐
│ (index)   │ synckit   │ sync-threads │ perf sync-threads │ deasync    │ perf deasync   │ make-synchronized │ perf make-synchronized │ native    │ perf native    │
├───────────┼───────────┼──────────────┼───────────────────┼────────────┼────────────────┼───────────────────┼────────────────────────┼───────────┼────────────────┤
│ loadTime  │ '6.46ms'  │ '0.91ms'     │ '7.11x slower'    │ '1.31ms'   │ '4.95x slower' │ '339.49ms'        │ '52.57x faster'        │ '0.66ms'  │ '9.74x slower' │
│ runTime   │ '55.62ms' │ '658.94ms'   │ '11.85x faster'   │ '542.90ms' │ '9.76x faster' │ '94.00ms'         │ '1.69x faster'         │ '13.53ms' │ '4.11x slower' │
│ totalTime │ '62.08ms' │ '659.85ms'   │ '10.63x faster'   │ '544.21ms' │ '8.77x faster' │ '433.49ms'        │ '6.98x faster'         │ '14.19ms' │ '4.37x slower' │
└───────────┴───────────┴──────────────┴───────────────────┴────────────┴────────────────┴───────────────────┴────────────────────────┴───────────┴────────────────┘
```

```sh
# esm
┌───────────┬───────────┬──────────────┬───────────────────┬────────────┬─────────────────┬───────────────────┬────────────────────────┬───────────┬─────────────────┐
│ (index)   │ synckit   │ sync-threads │ perf sync-threads │ deasync    │ perf deasync    │ make-synchronized │ perf make-synchronized │ native    │ perf native     │
├───────────┼───────────┼──────────────┼───────────────────┼────────────┼─────────────────┼───────────────────┼────────────────────────┼───────────┼─────────────────┤
│ loadTime  │ '10.19ms' │ '1.12ms'     │ '9.11x slower'    │ '2.13ms'   │ '4.79x slower'  │ '142.14ms'        │ '13.94x faster'        │ '0.44ms'  │ '23.32x slower' │
│ runTime   │ '59.83ms' │ '627.92ms'   │ '10.50x faster'   │ '598.27ms' │ '10.00x faster' │ '94.76ms'         │ '1.58x faster'         │ '15.83ms' │ '3.78x slower'  │
│ totalTime │ '70.02ms' │ '629.04ms'   │ '8.98x faster'    │ '600.40ms' │ '8.57x faster'  │ '236.90ms'        │ '3.38x faster'         │ '16.27ms' │ '4.30x slower'  │
└───────────┴───────────┴──────────────┴───────────────────┴────────────┴─────────────────┴───────────────────┴────────────────────────┴───────────┴─────────────────┘
```

See [benchmark.cjs](./benchmarks/benchmark.cjs.txt) and [benchmark.esm](./benchmarks/benchmark.esm.txt) for more details.

You can try it with running `yarn benchmark` by yourself. [Here](./benchmarks/benchmark.js) is the benchmark source code.

## Sponsors and Backers

[![Sponsors and Backers](https://raw.githubusercontent.com/1stG/static/master/sponsors.svg)](https://github.com/sponsors/JounQin)

### Sponsors

| 1stG                                                                                                                   | RxTS                                                                                                                   | UnTS                                                                                                                   |
| ---------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| [![1stG Open Collective sponsors](https://opencollective.com/1stG/organizations.svg)](https://opencollective.com/1stG) | [![RxTS Open Collective sponsors](https://opencollective.com/rxts/organizations.svg)](https://opencollective.com/rxts) | [![UnTS Open Collective sponsors](https://opencollective.com/unts/organizations.svg)](https://opencollective.com/unts) |

### Backers

| 1stG                                                                                                                | RxTS                                                                                                                | UnTS                                                                                                                |
| ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| [![1stG Open Collective backers](https://opencollective.com/1stG/individuals.svg)](https://opencollective.com/1stG) | [![RxTS Open Collective backers](https://opencollective.com/rxts/individuals.svg)](https://opencollective.com/rxts) | [![UnTS Open Collective backers](https://opencollective.com/unts/individuals.svg)](https://opencollective.com/unts) |

## Who are using `synckit`

- [`@cspell/eslint-plugin`](https://github.com/streetsidesoftware/cspell/blob/ec04bcee0c90ff4e2a9fb5ef4421714796fb58ba/packages/cspell-eslint-plugin/package.json#L80)
- [`astrojs-compiler-sync`](https://github.com/ota-meshi/astrojs-compiler-sync/blob/da4e86fd601755e40599d7f5121bc83d08255c42/package.json#L52)
- [`eslint-plugin-prettier`](https://github.com/prettier/eslint-plugin-prettier/blob/ca5eb3ec11c4ae511e1da22736c73b253210b73b/package.json#L67)
- [`eslint-plugin-prettier-vue`](https://github.com/meteorlxy/eslint-plugin-prettier-vue/blob/d3f6722303d66a2b223df2f750982e33c1143d5d/package.json#L40)
- [`eslint-mdx`](https://github.com/mdx-js/eslint-mdx/blob/4623359cc9784d3e38bd917ed001c5d7d826f990/packages/eslint-mdx/package.json#L40)
- [`prettier-plugin-packagejson`](https://github.com/matzkoh/prettier-plugin-packagejson/blob/eb7ade2a048d6d163cf8ef37e098ee273f72c585/package.json#L31)
- [`jest-snapshot`](https://github.com/jestjs/jest/blob/4e7d916ec6a16de5548273c17b5d2c5761b0aebb/packages/jest-snapshot/package.json#L42)

## Acknowledgements

This package is original inspired by [`esbuild`](https://github.com/evanw/esbuild) and [`sync-threads`](https://github.com/lambci/sync-threads).

## Changelog

Detailed changes for each release are documented in [CHANGELOG.md](./CHANGELOG.md).

## License

[MIT][] © [JounQin][]@[1stG.me][]

[`esbuild-register`]: https://github.com/egoist/esbuild-register
[`esbuild-runner`]: https://github.com/folke/esbuild-runner
[`@oxc-node/core`]: https://github.com/oxc-project/oxc-node
[`@swc-node/register`]: https://github.com/swc-project/swc-node/tree/master/packages/register
[`tsx`]: https://github.com/esbuild-kit/tsx
[1stG.me]: https://www.1stG.me
[JounQin]: https://github.com/JounQin
[MIT]: http://opensource.org/licenses/MIT
