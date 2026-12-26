/* eslint-disable @typescript-eslint/unbound-method */

import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import type { MessagePort } from 'node:worker_threads'

import { jest } from '@jest/globals'

import { installWorkerLoadGuard, markWorkerRegistered } from '../register.cjs'
import { createSharedBufferView, getFlag } from '../shared.cjs'

import {
  _dirname,
  testIf,
  workerCjsPath,
  workerCjsTsPath,
  workerJsPath,
  workerMjsAsMtsPath,
  workerMtsPath,
  workerTsPath,
} from './helpers.ts'

import {
  IMPORT_FLAG,
  IMPORT_FLAG_SUPPORTED,
  LOADER_FLAG,
  MODULE_REGISTER_SUPPORTED,
  NODE_VERSION,
  NO_STRIP_TYPES_FLAG,
  NO_STRIP_TYPES_FLAGS,
  NO_STRIP_TYPES_STABLE_FLAG,
  REQUIRE_ABBR_FLAG,
  REQUIRE_FLAG,
  STRIP_TYPES_NODE_VERSION,
  STRIP_TYPES_FLAG,
  TRANSFORM_TYPES_FLAG,
  TsRunner,
  compareNodeVersion,
  dataUrl,
  extractProperties,
  hasImportFlag,
  hasLoaderFlag,
  hasRequireFlag,
  overrideStdio,
  setupTsRunner,
  type StdioChunk,
} from 'synckit'

const setNodeVersion = (value: string) =>
  Object.defineProperty(process.versions, 'node', { value })

describe('helpers', () => {
  describe('flag detection utilities', () => {
    test('hasRequireFlag', () => {
      // Should return true when --require flag is present
      expect(hasRequireFlag([REQUIRE_FLAG, 'some-module'])).toBe(true)

      // Should return true when -r shorthand flag is present
      expect(hasRequireFlag([REQUIRE_ABBR_FLAG, 'some-module'])).toBe(true)

      // Should return true when flag is in the middle of array
      expect(
        hasRequireFlag(['--other-flag', REQUIRE_FLAG, 'some-module']),
      ).toBe(true)

      // Should return false when flag is not present
      expect(hasRequireFlag(['--other-flag'])).toBe(false)

      // Should return false for empty array
      expect(hasRequireFlag([])).toBe(false)
    })

    test('hasImportFlag', () => {
      // Should return true when --import flag is present
      expect(hasImportFlag([IMPORT_FLAG, 'some-module'])).toBe(true)

      expect(hasImportFlag([IMPORT_FLAG, 'some-module'], 'some-module')).toBe(
        true,
      )
      expect(hasImportFlag([IMPORT_FLAG, 'some-module'], 'other')).toBe(false)
      expect(hasImportFlag([`${IMPORT_FLAG}=some-module`], 'some-module')).toBe(
        true,
      )
      expect(hasImportFlag([`${IMPORT_FLAG}=some-module`], 'other')).toBe(false)

      // Should return true when flag is in the middle of array
      expect(hasImportFlag(['--other-flag', IMPORT_FLAG, 'some-module'])).toBe(
        true,
      )

      // Should return false when flag is not present
      expect(hasImportFlag(['--other-flag'])).toBe(false)

      // Should return false for empty array
      expect(hasImportFlag([])).toBe(false)
    })

    test('hasLoaderFlag', () => {
      // Should return true when --loader flag is present
      expect(hasLoaderFlag([LOADER_FLAG, 'some-loader'])).toBe(true)

      // Should return true when flag is in the middle of array
      expect(hasLoaderFlag(['--other-flag', LOADER_FLAG, 'some-module'])).toBe(
        true,
      )

      // Should return false when flag is not present
      expect(hasLoaderFlag(['--other-flag'])).toBe(false)

      // Should return false for empty array
      expect(hasLoaderFlag([])).toBe(false)
    })

    /** Runs `fn` with the process's runtime flags replaced, restoring them afterwards. */
    const withExecArgv = (execArgv: string[], fn: () => void) => {
      const previous = process.execArgv
      process.execArgv = execArgv
      try {
        fn()
      } finally {
        process.execArgv = previous
      }
    }

    test('getFlag reads a value joined with = or given as the next argument', () => {
      withExecArgv(['--key=value'], () => {
        expect(getFlag('--key')).toBe('value')
      })
      withExecArgv(['--key', 'value'], () => {
        expect(getFlag('--key')).toBe('value')
      })
      withExecArgv(['--other', '--key=value'], () => {
        expect(getFlag('--key')).toBe('value')
      })
      // the last occurrence wins, as it does for Node itself
      withExecArgv(['--key=first', '--key=second'], () => {
        expect(getFlag('--key')).toBe('second')
      })
      withExecArgv(['--key', 'first', '--key=second'], () => {
        expect(getFlag('--key')).toBe('second')
      })
    })

    test('getFlag unquotes a value', () => {
      withExecArgv(['--key', "'value'"], () => {
        expect(getFlag('--key')).toBe('value')
      })
      withExecArgv(['--key', '"value"'], () => {
        expect(getFlag('--key')).toBe('value')
      })
      withExecArgv(['--key="value"'], () => {
        expect(getFlag('--key')).toBe('value')
      })
      // only a matching pair is removed
      withExecArgv(['--key', "'value"], () => {
        expect(getFlag('--key')).toBe("'value")
      })
    })

    test('getFlag tells a flag without a value from an absent flag', () => {
      withExecArgv(['--key'], () => {
        expect(getFlag('--key')).toBe('')
      })
      withExecArgv(['--key='], () => {
        expect(getFlag('--key')).toBe('')
      })
      // a following flag is not this flag's value
      withExecArgv(['--key', '--other'], () => {
        expect(getFlag('--key')).toBe('')
      })
      withExecArgv(['--other'], () => {
        expect(getFlag('--key')).toBeUndefined()
      })
      withExecArgv([], () => {
        expect(getFlag('--key')).toBeUndefined()
      })
    })

    test('getFlag takes any of a set of names', () => {
      const require = new Set(['-r', '--require'])
      withExecArgv(['-r', 'value'], () => {
        expect(getFlag(require)).toBe('value')
      })
      withExecArgv(['--require=value'], () => {
        expect(getFlag(require)).toBe('value')
      })
      withExecArgv(['--other', 'value'], () => {
        expect(getFlag(require)).toBeUndefined()
      })
      // the last name found wins, whatever its form
      withExecArgv(['--require=first', '-r', 'second'], () => {
        expect(getFlag(require)).toBe('second')
      })
    })

    test('getFlag skips the values that are not the accepted one', () => {
      const require = new Set(['-r', '--require'])
      withExecArgv(['--require', 'first', '-r', 'second'], () => {
        expect(getFlag(require)).toBe('second')
        // a value that is not accepted does not end the scan
        expect(getFlag(require, 'second')).toBe('second')
        expect(getFlag(require, 'first')).toBe('first')
        expect(getFlag(require, 'third')).toBeUndefined()
      })
    })

    test('getFlag does not read a script argument', () => {
      // a flag after the script path reaches `argv`, which Node does not apply
      process.argv.push('--key=value')
      try {
        expect(getFlag('--key')).toBeUndefined()
      } finally {
        process.argv.pop()
      }
    })

    test('getFlag reads a quoted NODE_OPTIONS value the way the runtime does', () => {
      // double quotes group and are removed, and a backslash inside them escapes, so the value is
      // the one the runtime applies. A relative path keeps platform separators out of the value
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'synckit-flags-'))
      const probe = path.join(dir, 'probe.cjs')
      fs.writeFileSync(path.join(dir, 'required file.cjs'), '')
      fs.writeFileSync(path.join(dir, 'ab.cjs'), '')
      fs.writeFileSync(
        probe,
        `process.stdout.write(require(${JSON.stringify(
          path.join(_dirname, '../shared.cjs'),
        )}).getFlag('--require') ?? '')`,
      )
      const read = (nodeOptions: string) =>
        execFileSync(process.execPath, [probe], {
          encoding: 'utf8',
          cwd: dir,
          env: { ...process.env, NODE_OPTIONS: nodeOptions },
        })
      try {
        // a quoted value with a space stays one argument
        expect(read('--require "./required file.cjs"')).toBe(
          './required file.cjs',
        )
        // and the backslash escapes, as it does for the runtime
        expect(read(String.raw`--require "./a\b.cjs"`)).toBe('./ab.cjs')
      } finally {
        fs.rmSync(dir, { recursive: true, force: true })
      }
    })
  })

  describe('dataUrl', () => {
    test('should encode JavaScript code into a data URL', () => {
      const code = 'console.log("Hello, world!")'
      const url = dataUrl(code)

      expect(url).toBeInstanceOf(URL)
      expect(url.protocol).toBe('data:')
      expect(url.href).toContain('text/javascript')
      expect(decodeURIComponent(url.href.split(',')[1])).toBe(code)
    })

    test('should handle empty code', () => {
      const url = dataUrl('')
      expect(url.href).toContain('text/javascript')
      expect(url.href.split(',')[1]).toBe('')
    })

    test('should properly encode special characters', () => {
      const code = 'const x = "a&b=c"; // special chars: <>?#'
      const url = dataUrl(code)
      expect(decodeURIComponent(url.href.split(',')[1])).toBe(code)
    })
  })

  describe('extractProperties', () => {
    test('should create a shallow copy of object properties', () => {
      const original = { a: 1, b: 'string', c: true }
      const copy = extractProperties(original)

      expect(copy).toEqual(original)
      expect(copy).not.toBe(original) // Different object reference
    })

    test('should handle nested objects (shallow copy only)', () => {
      const nested = { x: { y: 2 } }
      const original = { a: 1, nested }
      const copy = extractProperties(original)

      // the declaration says property bag, so reaching into the copy takes a cast
      expect((copy as { nested: unknown }).nested).toBe(original.nested) // Same nested object reference
      expect(copy).toEqual(original)
    })

    test('should return undefined for undefined input', () => {
      expect(extractProperties()).toBeUndefined()
    })

    test('should handle Error objects with custom properties', () => {
      const error = new Error('test error')
      Object.assign(error, { code: 'ERR_TEST', warnings: ['warning1'] })

      interface CustomError extends Error {
        code: string
        warnings: string[]
      }

      const copy = extractProperties(error) as CustomError
      expect(copy.message).toBeUndefined() // `message` is non-enumerable
      expect(copy.code).toBe('ERR_TEST')
      expect(copy.warnings).toEqual(['warning1'])
    })
  })

  describe('setupTsRunner', () => {
    afterEach(() => {
      jest.restoreAllMocks()
    })

    test('should identify JS file correctly', () => {
      const result = setupTsRunner(workerCjsPath)

      expect(result.ext).toBe('.cjs')
      expect(result.isTs).toBe(false)
      expect(result.tsUseEsm).toBe(false)
      expect(result.workerPath).toBe(workerCjsPath)
    })

    test('should identify TS file correctly', () => {
      const result = setupTsRunner(workerCjsTsPath, {
        tsRunner: TsRunner.TsNode,
      })

      expect(result.ext).toBe('.ts')
      expect(result.isTs).toBe(true)
      expect(result.tsRunner).toBe(TsRunner.TsNode)
      expect(result.execArgv).toContain(REQUIRE_ABBR_FLAG)
      expect(result.execArgv).toContain('ts-node/register')
      expect(result.workerPath).toBe(workerCjsTsPath)
    })

    test('should handle ESM TS files with ts-node runner', () => {
      const result = setupTsRunner(workerTsPath, {
        tsRunner: TsRunner.TsNode,
      })

      expect(result.tsUseEsm).toBe(true)
      expect(result.execArgv).toContain(LOADER_FLAG)
      expect(result.execArgv).toContain('ts-node/esm')
    })

    test('should handle .mts files properly', () => {
      const result = setupTsRunner(workerMjsAsMtsPath, {
        tsRunner: TsRunner.TsNode,
      })

      expect(result.ext).toBe('.mts')
      expect(result.isTs).toBe(true)
      expect(result.tsUseEsm).toBe(true)
      expect(result.execArgv).toContain(LOADER_FLAG)
      expect(result.execArgv).toContain('ts-node/esm')
      expect(result.workerPath).toBe(workerMtsPath)
    })

    test.each([TsRunner.SWC, TsRunner.TSX])(
      'uses the supported ESM registration flag for %s',
      tsRunner => {
        const { execArgv } = setupTsRunner(workerTsPath, { tsRunner })
        const supportsImport =
          process.allowedNodeEnvironmentFlags.has(IMPORT_FLAG) &&
          MODULE_REGISTER_SUPPORTED

        expect(execArgv).toContain(supportsImport ? IMPORT_FLAG : LOADER_FLAG)
      },
    )

    testIf(IMPORT_FLAG_SUPPORTED)(
      'adds the selected ESM runner import alongside an unrelated preload',
      () => {
        // eslint-disable-next-line jest/no-standalone-expect
        expect(
          setupTsRunner(workerTsPath, {
            tsRunner: TsRunner.TSX,
            execArgv: [IMPORT_FLAG, 'unrelated'],
          }).execArgv,
        ).toEqual([IMPORT_FLAG, TsRunner.TSX, IMPORT_FLAG, 'unrelated'])

        // eslint-disable-next-line jest/no-standalone-expect
        expect(
          setupTsRunner(workerTsPath, {
            tsRunner: TsRunner.SWC,
            execArgv: [IMPORT_FLAG, 'unrelated'],
          }).execArgv,
        ).toEqual([
          IMPORT_FLAG,
          '@swc-node/register/esm-register',
          IMPORT_FLAG,
          'unrelated',
        ])

        // eslint-disable-next-line jest/no-standalone-expect
        expect(
          setupTsRunner(workerTsPath, {
            tsRunner: TsRunner.OXC,
            execArgv: [IMPORT_FLAG, 'unrelated'],
          }).execArgv,
        ).toEqual([
          IMPORT_FLAG,
          '@oxc-node/core/register',
          IMPORT_FLAG,
          'unrelated',
        ])
      },
    )

    describe('module.register support by Node version', () => {
      afterEach(() => {
        setNodeVersion(NODE_VERSION)
        jest.resetModules()
      })

      test.each([
        ['18.18.0', false],
        ['18.19.0', true],
        ['19.9.0', false],
        ['20.5.1', false],
        ['20.6.0', true],
        ['20.8.0', true],
      ])('Node %s: %s', async (version, expected) => {
        setNodeVersion(version)
        jest.resetModules()
        const synckit = await import('synckit')

        expect(synckit.MODULE_REGISTER_SUPPORTED).toBe(expected)
      })
    })

    describe('type stripping flags by Node version', () => {
      afterEach(() => {
        setNodeVersion(NODE_VERSION)
        jest.resetModules()
      })

      // `--experimental-transform-types` support follows the running Node's flags,
      // since Node 26 removed the flag even though its version is above 22.7.
      const transformTypesFlags = process.allowedNodeEnvironmentFlags.has(
        TRANSFORM_TYPES_FLAG,
      )
        ? [TRANSFORM_TYPES_FLAG]
        : [STRIP_TYPES_FLAG]

      // https://github.com/un-ts/synckit/issues/289
      test.each<[string, boolean, string[]]>([
        ['22.6.0', false, transformTypesFlags],
        ['22.17.1', false, transformTypesFlags],
        ['22.18.0', true, []],
        ['22.23.4', true, []],
        ['23.5.0', false, transformTypesFlags],
        ['23.6.0', true, []],
        ['24.0.0', true, []],
        ['26.0.0', true, []],
      ])(
        'Node %s strips types by default: %s',
        async (version, stripsByDefault, expectedFlags) => {
          setNodeVersion(version)
          jest.resetModules()
          const synckit = await import('synckit')

          expect(synckit.STRIP_TYPES_BY_DEFAULT).toBe(stripsByDefault)

          const { execArgv } = synckit.setupTsRunner(workerTsPath, {
            tsRunner: TsRunner.Node,
          })

          expect(
            execArgv.filter(
              flag =>
                flag === STRIP_TYPES_FLAG || flag === TRANSFORM_TYPES_FLAG,
            ),
          ).toEqual(expectedFlags)
        },
      )

      test.each<[string]>([[STRIP_TYPES_FLAG], [TRANSFORM_TYPES_FLAG]])(
        'keeps an explicit %s flag when Node needs one',
        async flag => {
          setNodeVersion('22.17.1')
          jest.resetModules()
          const synckit = await import('synckit')

          const { execArgv } = synckit.setupTsRunner(workerTsPath, {
            tsRunner: TsRunner.Node,
            execArgv: [flag],
          })

          expect(execArgv).toEqual([flag])
        },
      )

      test.each<[string, string]>([
        [STRIP_TYPES_FLAG, '22.17.1'],
        [TRANSFORM_TYPES_FLAG, '22.17.1'],
      ])('keeps %s from NODE_OPTIONS on Node %s', async (flag, version) => {
        setNodeVersion(version)
        const nodeOptions = process.env.NODE_OPTIONS
        process.env.NODE_OPTIONS = flag
        try {
          jest.resetModules()
          const synckit = await import('synckit')
          const { execArgv } = synckit.setupTsRunner(workerTsPath, {
            tsRunner: TsRunner.Node,
          })

          expect(execArgv).toEqual([])
        } finally {
          if (nodeOptions == null) {
            delete process.env.NODE_OPTIONS
          } else {
            process.env.NODE_OPTIONS = nodeOptions
          }
        }
      })

      test.each([...NO_STRIP_TYPES_FLAGS])(
        'adds a flag when NODE_OPTIONS uses %s on a default version',
        async noStripTypesFlag => {
          setNodeVersion('22.18.0')
          const features = Object.getOwnPropertyDescriptor(
            process.features,
            'typescript',
          )
          Object.defineProperty(process.features, 'typescript', {
            configurable: true,
            value: 'strip',
          })
          const nodeOptions = process.env.NODE_OPTIONS

          process.env.NODE_OPTIONS = noStripTypesFlag
          try {
            jest.resetModules()
            const synckit = await import('synckit')
            const { execArgv } = synckit.setupTsRunner(workerTsPath, {
              tsRunner: TsRunner.Node,
            })

            expect(execArgv).toEqual([STRIP_TYPES_FLAG])
          } finally {
            if (nodeOptions == null) {
              delete process.env.NODE_OPTIONS
            } else {
              process.env.NODE_OPTIONS = nodeOptions
            }
            if (features) {
              Object.defineProperty(process.features, 'typescript', features)
            } else {
              Reflect.deleteProperty(process.features, 'typescript')
            }
          }
        },
      )

      test.each([...NO_STRIP_TYPES_FLAGS])(
        'treats %s in NODE_OPTIONS as disabling stripping',
        async noStripTypesFlag => {
          setNodeVersion('26.0.0')
          const features = Object.getOwnPropertyDescriptor(
            process.features,
            'typescript',
          )
          Object.defineProperty(process.features, 'typescript', {
            configurable: true,
            value: false,
          })
          const nodeOptions = process.env.NODE_OPTIONS

          process.env.NODE_OPTIONS = noStripTypesFlag
          try {
            jest.resetModules()
            const synckit = await import('synckit')

            expect(synckit.NO_STRIP_TYPES).toBe(true)
            expect(() =>
              synckit.setupTsRunner(workerTsPath, {
                tsRunner: TsRunner.Node,
              }),
            ).toThrow('type stripping is disabled explicitly')
          } finally {
            if (nodeOptions == null) {
              delete process.env.NODE_OPTIONS
            } else {
              process.env.NODE_OPTIONS = nodeOptions
            }
            if (features) {
              Object.defineProperty(process.features, 'typescript', features)
            } else {
              Reflect.deleteProperty(process.features, 'typescript')
            }
          }
        },
      )

      test.each([...NO_STRIP_TYPES_FLAGS])(
        'honors %s in worker execArgv',
        async noStripTypesFlag => {
          setNodeVersion('26.0.0')
          jest.resetModules()
          const synckit = await import('synckit')

          expect(() =>
            synckit.setupTsRunner(workerTsPath, {
              tsRunner: TsRunner.Node,
              execArgv: [noStripTypesFlag],
            }),
          ).toThrow('type stripping is disabled explicitly')
          expect(() =>
            synckit.setupTsRunner(workerTsPath, {
              tsRunner: TsRunner.Node,
              execArgv: [STRIP_TYPES_FLAG, noStripTypesFlag],
            }),
          ).toThrow('type stripping is disabled explicitly')
          const { execArgv } = synckit.setupTsRunner(workerTsPath, {
            tsRunner: TsRunner.Node,
            execArgv: [noStripTypesFlag, STRIP_TYPES_FLAG],
          })

          expect(execArgv).toEqual([noStripTypesFlag, STRIP_TYPES_FLAG])
        },
      )

      const runStripProbe = (noStripTypesFlag: string) => {
        const dir = fs.mkdtempSync(
          path.join(os.tmpdir(), 'synckit-inherited-strip-'),
        )
        const probe = path.join(dir, 'probe.cjs')
        fs.writeFileSync(
          probe,
          `const { createSyncFn } = require(${JSON.stringify(
            path.join(_dirname, '../lib/index.cjs'),
          )})
const fn = createSyncFn(${JSON.stringify(workerTsPath)})
process.stdout.write(String(fn(1, 0)))`,
        )
        try {
          return execFileSync(process.execPath, [STRIP_TYPES_FLAG, probe], {
            encoding: 'utf8',
            env: {
              ...process.env,
              NODE_OPTIONS: noStripTypesFlag,
            },
          })
        } finally {
          fs.rmSync(dir, { recursive: true, force: true })
        }
      }

      testIf(compareNodeVersion(STRIP_TYPES_NODE_VERSION) >= 0)(
        'loads a TS worker when NODE_OPTIONS disables stripping and CLI enables it',
        () => {
          // eslint-disable-next-line jest/no-standalone-expect
          expect(runStripProbe(NO_STRIP_TYPES_FLAG)).toBe('1')
        },
      )

      testIf(
        process.allowedNodeEnvironmentFlags.has(NO_STRIP_TYPES_STABLE_FLAG),
      )(
        'loads a TS worker when the stable NODE_OPTIONS flag disables stripping and CLI enables it',
        () => {
          // eslint-disable-next-line jest/no-standalone-expect
          expect(runStripProbe(NO_STRIP_TYPES_STABLE_FLAG)).toBe('1')
        },
      )
    })

    test('should handle OXC runner', () => {
      const { execArgv } = setupTsRunner(workerTsPath, {
        tsRunner: TsRunner.OXC,
      })

      expect(execArgv).toContain(IMPORT_FLAG)
      expect(execArgv).toContain('@oxc-node/core/register')
    })

    test('should throw error for unknown runner', () => {
      expect(() => {
        setupTsRunner(workerTsPath, {
          // @ts-expect-error -- intended
          tsRunner: 'unknown-runner',
        })
      }).toThrow('Unknown ts runner')
    })

    test('ignores options inherited from Object.prototype', () => {
      // type-coverage:ignore-next-line -- type-coverage does not type `Object.prototype`
      const objectPrototype = Object.prototype as Record<string, unknown>
      const previous = Object.getOwnPropertyDescriptor(
        objectPrototype,
        'execArgv',
      )
      Object.defineProperty(objectPrototype, 'execArgv', {
        configurable: true,
        value: [REQUIRE_ABBR_FLAG, '/evil.js'],
        writable: true,
      })

      try {
        const { execArgv } = setupTsRunner(workerJsPath)

        expect(execArgv).not.toContain('/evil.js')
      } finally {
        if (previous) {
          Object.defineProperty(objectPrototype, 'execArgv', previous)
        } else {
          delete objectPrototype.execArgv
        }
      }
    })
  })

  describe('overrideStdio', () => {
    // Save original _writev methods
    const originalStdoutWritev = process.stdout._writev
    const originalStderrWritev = process.stderr._writev

    afterEach(() => {
      // Restore original methods after each test
      process.stdout._writev = originalStdoutWritev
      process.stderr._writev = originalStderrWritev
    })

    test('should override stdout._writev', () => {
      const stdio: StdioChunk[] = []
      overrideStdio(stdio)

      // Test that _writev was replaced with a new function
      expect(process.stdout._writev).not.toBe(originalStdoutWritev)
      expect(process.stderr._writev).not.toBe(originalStderrWritev)

      // Test the functionality by calling the new _writev directly
      const callback = jest.fn()
      const chunks = [{ chunk: Buffer.from('test'), encoding: 'utf8' as const }]

      process.stdout._writev!(chunks, callback)

      expect(stdio).toHaveLength(1)
      expect(stdio[0].type).toBe('stdout')
      expect(stdio[0].chunk).toEqual(Buffer.from('test'))
      expect(callback).toHaveBeenCalled()
    })

    test('should override stderr._writev', () => {
      const stdio: StdioChunk[] = []
      overrideStdio(stdio)

      const chunks = [
        { chunk: Buffer.from('test error'), encoding: 'utf8' as const },
      ]
      const callback = jest.fn()

      process.stderr._writev!(chunks, callback)

      expect(stdio).toHaveLength(1)
      expect(stdio[0]).toEqual({
        type: 'stderr',
        chunk: Buffer.from('test error'),
        encoding: 'utf8',
      })
      expect(callback).toHaveBeenCalled()
    })
  })

  describe('worker load guard', () => {
    const createPort = (failCount = 0) => {
      const messages: unknown[] = []
      let calls = 0
      const port = {
        postMessage: (message: unknown) => {
          calls += 1
          if (calls <= failCount) {
            throw new Error('not cloneable')
          }
          messages.push(message)
        },
      } as unknown as MessagePort
      return { messages, port }
    }

    const install = (port: MessagePort, view: Int32Array) => {
      installWorkerLoadGuard({ workerPort: port, sharedBufferView: view })
      return process.listeners('uncaughtException').pop() as unknown as (
        error: unknown,
      ) => void
    }

    const listeners = () => process.listenerCount('uncaughtException')

    // the guard registers listeners on the process — `exit` included — so snapshot them all so
    // they cannot leak into the next test, where enough leaked `exit` listeners make Node warn
    let beforeListeners: {
      uncaughtException: unknown[]
      unhandledRejection: unknown[]
      exit: unknown[]
    }

    /** Drop any listener the guard added since the snapshot. */
    const removeAddedListeners = () => {
      for (const listener of process.listeners('uncaughtException')) {
        if (!beforeListeners.uncaughtException.includes(listener)) {
          process.off('uncaughtException', listener)
        }
      }
      for (const listener of process.listeners('unhandledRejection')) {
        if (!beforeListeners.unhandledRejection.includes(listener)) {
          process.off('unhandledRejection', listener)
        }
      }
      for (const listener of process.listeners('exit')) {
        if (!beforeListeners.exit.includes(listener)) {
          process.off('exit', listener)
        }
      }
    }

    beforeEach(() => {
      beforeListeners = {
        uncaughtException: process.listeners('uncaughtException'),
        unhandledRejection: process.listeners('unhandledRejection'),
        exit: process.listeners('exit'),
      }
      // a report stops the worker; jest-runner installs its own `process.exit` when the file
      // runs, so spy on it here, after that replacement is in place
      jest
        .spyOn(process, 'exit')
        .mockImplementation(((code?: number) => code) as never)
    })

    afterEach(() => {
      removeAddedListeners()
      jest.restoreAllMocks()
    })

    test('reports the error with its properties and wakes the main thread', () => {
      const { messages, port } = createPort()
      const view = createSharedBufferView()

      const guard = install(port, view)
      guard(Object.assign(new Error('boom'), { code: 'E_BOOM' }))

      expect(messages).toHaveLength(1)
      const [message] = messages as [
        { error: Error; workerFailure: boolean; properties: unknown },
      ]
      expect(message.workerFailure).toBe(true)
      expect(message.error.message).toBe('boom')
      expect(message.properties).toEqual({ code: 'E_BOOM' })
      expect(Atomics.load(view, 0)).toBe(1)
      expect(jest.mocked(process.exit)).toHaveBeenCalledWith(1)
      // a failure is reported and stops the worker once
      guard(new Error('again'))
      expect(messages).toHaveLength(1)
      expect(Atomics.load(view, 0)).toBe(1)
    })

    test('reports a falsy failure as it is', () => {
      const { messages, port } = createPort()
      const view = createSharedBufferView()

      install(port, view)(null)

      const [message] = messages as [{ error: unknown }]
      expect(message.error).toBeNull()
      expect(Atomics.load(view, 0)).toBe(1)
    })

    test('wakes the main thread even when reading the properties throws', () => {
      const { messages, port } = createPort()
      const view = createSharedBufferView()
      const error = new Error('boom')
      Object.defineProperty(error, 'trap', {
        enumerable: true,
        get() {
          throw new Error('nope')
        },
      })

      install(port, view)(error)

      // the property copy threw, so the bare error was posted instead, and the caller is woken
      expect(messages).toHaveLength(1)
      const [message] = messages as [{ error: Error }]
      expect(message.error).toBe(error)
      expect(Atomics.load(view, 0)).toBe(1)
    })

    test('wakes the main thread when the error cannot be serialized', () => {
      const { messages, port } = createPort(1)
      const view = createSharedBufferView()

      install(port, view)(new Error('boom'))

      expect(messages).toHaveLength(1)
      const [message] = messages as [{ error: Error }]
      // the first post failed, so the bare original error is sent instead of a synthetic one
      expect(message.error.message).toBe('boom')
      expect(Atomics.load(view, 0)).toBe(1)
    })

    test('names the reason in the synthesized error', () => {
      // the port refuses the full error and the bare one, so the synthetic error is what is left
      const loadFailure = createPort(2)
      install(loadFailure.port, createSharedBufferView())(new Error('boom'))

      const [loadFailureMessage] = loadFailure.messages as [{ error: Error }]
      expect(loadFailureMessage.error.message).toBe(
        'Worker module failed to load: boom',
      )

      const registered = createPort(2)
      const registeredView = createSharedBufferView()
      const guard = install(registered.port, registeredView)
      markWorkerRegistered(registeredView)
      guard(new Error('boom'))

      const [registeredMessage] = registered.messages as [{ error: Error }]
      expect(registeredMessage.error.message).toBe('Worker failed: boom')
    })

    test('falls back to `instanceof` when `Error.isError` is unavailable', async () => {
      const descriptor = Object.getOwnPropertyDescriptor(Error, 'isError')
      Reflect.deleteProperty(Error, 'isError')
      jest.resetModules()
      try {
        const { installWorkerLoadGuard: installWithoutIsError } =
          await import('../register.cjs')
        // the registry really was reset, so the module saw `Error.isError` absent
        expect(installWithoutIsError).not.toBe(installWorkerLoadGuard)

        const { messages, port } = createPort(2)
        const view = createSharedBufferView()
        installWithoutIsError({ workerPort: port, sharedBufferView: view })

        const guard = process
          .listeners('uncaughtException')
          .pop() as unknown as (error: unknown) => void
        guard(new Error('boom'))

        const [message] = messages as [{ error: Error }]
        expect(message.error.message).toBe('Worker module failed to load: boom')
      } finally {
        if (descriptor) {
          Object.defineProperty(Error, 'isError', descriptor)
        }
        jest.resetModules()
      }
    })

    test('stops the worker for both uncaught exceptions and unhandled rejections', () => {
      const { messages, port } = createPort()
      const view = createSharedBufferView()
      install(port, view)
      const rejectionGuard = process
        .listeners('unhandledRejection')
        .pop() as unknown as (reason: unknown) => void
      markWorkerRegistered(view)

      rejectionGuard(new Error('rejection boom'))

      expect(messages).toHaveLength(1)
      expect(jest.mocked(process.exit)).toHaveBeenCalledWith(1)
    })

    test('arms once', () => {
      const { port } = createPort()
      const view = createSharedBufferView()
      const before = listeners()

      install(port, view)
      expect(listeners()).toBe(before + 1)

      // arming again is a no-op
      installWorkerLoadGuard({ workerPort: port, sharedBufferView: view })
      expect(listeners()).toBe(before + 1)
    })
  })
})
