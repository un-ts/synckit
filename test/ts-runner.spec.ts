/* eslint-disable jest/no-conditional-expect, jest/valid-title */

import path from 'node:path'

import { jest } from '@jest/globals'

import { _dirname, testIf } from './helpers.js'
import type { AsyncWorkerFn } from './types.js'

import {
  STRIP_TYPES_NODE_VERSION,
  TsRunner,
  MODULE_REGISTER_SUPPORTED,
  NO_STRIP_TYPES_FLAG,
  NO_STRIP_TYPES_STABLE_FLAG,
  compareNodeVersion,
  TS_ESM_PARTIAL_SUPPORTED,
  MTS_SUPPORTED,
} from 'synckit'

beforeEach(() => {
  jest.resetModules()
})

const workerJsPath = path.resolve(_dirname, 'worker-js')
const workerMjsPath = path.resolve(_dirname, 'worker.mjs')
const workerMtsPath = path.resolve(_dirname, 'worker-mts.mjs')
const workerEnumPath = path.resolve(_dirname, 'worker-enum.ts')

// Real worker runs are gated only on Node lines where tsx itself supports a
// TypeScript worker entry; other lines are upstream-unsupported.
const canRunTsxEnumWorker =
  (compareNodeVersion('18.18') >= 0 && compareNodeVersion('18.19') < 0) ||
  (compareNodeVersion('22.22.3') >= 0 && compareNodeVersion('23') < 0) ||
  (compareNodeVersion('24.11.1') >= 0 && compareNodeVersion('25') < 0) ||
  compareNodeVersion('25.1') >= 0

const canRunTsxMtsWorker = TS_ESM_PARTIAL_SUPPORTED || canRunTsxEnumWorker

test(TsRunner.EsbuildRegister, async () => {
  const { createSyncFn } = await import('synckit')

  let syncFn = createSyncFn<AsyncWorkerFn>(workerJsPath, {
    tsRunner: TsRunner.EsbuildRegister,
  })
  expect(syncFn(1)).toBe(1)
  expect(syncFn(2)).toBe(2)
  expect(syncFn(5)).toBe(5)

  syncFn = createSyncFn<AsyncWorkerFn>(workerMjsPath, {
    tsRunner: TsRunner.EsbuildRegister,
  })
  expect(syncFn(1)).toBe(1)
  expect(syncFn(2)).toBe(2)
  expect(syncFn(5)).toBe(5)

  if (TS_ESM_PARTIAL_SUPPORTED) {
    expect(() =>
      createSyncFn<AsyncWorkerFn>(workerMtsPath, {
        tsRunner: TsRunner.EsbuildRegister,
      }),
    ).toThrow('esbuild-register is not supported for .mts files yet')
  }
})

test(TsRunner.EsbuildRunner, async () => {
  const { createSyncFn } = await import('synckit')

  let syncFn = createSyncFn<AsyncWorkerFn>(workerJsPath, {
    tsRunner: TsRunner.EsbuildRunner,
  })
  expect(syncFn(1)).toBe(1)
  expect(syncFn(2)).toBe(2)
  expect(syncFn(5)).toBe(5)

  syncFn = createSyncFn<AsyncWorkerFn>(workerMjsPath, {
    tsRunner: TsRunner.EsbuildRunner,
  })
  expect(syncFn(1)).toBe(1)
  expect(syncFn(2)).toBe(2)
  expect(syncFn(5)).toBe(5)

  if (TS_ESM_PARTIAL_SUPPORTED) {
    expect(() =>
      createSyncFn<AsyncWorkerFn>(workerMtsPath, {
        tsRunner: TsRunner.EsbuildRunner,
      }),
    ).toThrow('esbuild-runner is not supported for .mts files yet')
  }
})

test(TsRunner.OXC, async () => {
  const { createSyncFn } = await import('synckit')

  let syncFn = createSyncFn<AsyncWorkerFn>(workerJsPath, {
    tsRunner: TsRunner.OXC,
  })
  expect(syncFn(1)).toBe(1)
  expect(syncFn(2)).toBe(2)
  expect(syncFn(5)).toBe(5)

  syncFn = createSyncFn<AsyncWorkerFn>(workerMjsPath, {
    tsRunner: TsRunner.OXC,
  })
  expect(syncFn(1)).toBe(1)
  expect(syncFn(2)).toBe(2)
  expect(syncFn(5)).toBe(5)

  if (TS_ESM_PARTIAL_SUPPORTED) {
    expect(() =>
      createSyncFn<AsyncWorkerFn>(workerMtsPath, {
        tsRunner: TsRunner.OXC,
      }),
    ).toThrow('oxc is not supported for .mts files yet')
  } else if (MTS_SUPPORTED) {
    syncFn = createSyncFn<AsyncWorkerFn>(workerMtsPath, {
      tsRunner: TsRunner.OXC,
    })
    expect(syncFn(1)).toBe(1)
    expect(syncFn(2)).toBe(2)
    expect(syncFn(5)).toBe(5)
  }
})

test(TsRunner.SWC, async () => {
  const { createSyncFn } = await import('synckit')

  let syncFn = createSyncFn<AsyncWorkerFn>(workerJsPath, {
    tsRunner: TsRunner.SWC,
  })
  expect(syncFn(1)).toBe(1)
  expect(syncFn(2)).toBe(2)
  expect(syncFn(5)).toBe(5)

  syncFn = createSyncFn<AsyncWorkerFn>(workerMjsPath, {
    tsRunner: TsRunner.SWC,
  })
  expect(syncFn(1)).toBe(1)
  expect(syncFn(2)).toBe(2)
  expect(syncFn(5)).toBe(5)

  if (TS_ESM_PARTIAL_SUPPORTED) {
    expect(() =>
      createSyncFn<AsyncWorkerFn>(workerMtsPath, {
        tsRunner: TsRunner.SWC,
      }),
    ).toThrow('swc is not supported for .mts files yet')
  } else if (MTS_SUPPORTED) {
    syncFn = createSyncFn<AsyncWorkerFn>(workerMtsPath, {
      tsRunner: TsRunner.SWC,
    })
    expect(syncFn(1)).toBe(1)
    expect(syncFn(2)).toBe(2)
    expect(syncFn(5)).toBe(5)
  }
})

test(TsRunner.TSX, async () => {
  const { createSyncFn } = await import('synckit')

  let syncFn = createSyncFn<AsyncWorkerFn>(workerJsPath, {
    tsRunner: TsRunner.TSX,
  })
  expect(syncFn(1)).toBe(1)
  expect(syncFn(2)).toBe(2)
  expect(syncFn(5)).toBe(5)

  if (canRunTsxMtsWorker) {
    syncFn = createSyncFn<AsyncWorkerFn>(workerMtsPath, {
      tsRunner: TsRunner.TSX,
    })
    expect(syncFn(1)).toBe(1)
    expect(syncFn(2)).toBe(2)
    expect(syncFn(5)).toBe(5)
  } else {
    expect(() =>
      createSyncFn<AsyncWorkerFn>(workerMtsPath, {
        tsRunner: TsRunner.TSX,
      }),
    ).toThrow('tsx is not supported for .mts files yet')
  }
})

testIf(MODULE_REGISTER_SUPPORTED)(
  'runs TypeScript enums through SWC in a worker',
  async () => {
    const { createSyncFn } = await import('synckit')
    const syncFn = createSyncFn<AsyncWorkerFn>(workerEnumPath, {
      tsRunner: TsRunner.SWC,
    })

    // eslint-disable-next-line jest/no-standalone-expect
    expect(syncFn(1)).toBe(2)
  },
)

testIf(canRunTsxEnumWorker)(
  'runs TypeScript enums through TSX in a worker',
  async () => {
    const { createSyncFn } = await import('synckit')
    const syncFn = createSyncFn<AsyncWorkerFn>(workerEnumPath, {
      tsRunner: TsRunner.TSX,
    })

    // eslint-disable-next-line jest/no-standalone-expect
    expect(syncFn(1)).toBe(2)
  },
)

test(TsRunner.Node, async () => {
  const { createSyncFn } = await import('synckit')

  // <
  if (compareNodeVersion(STRIP_TYPES_NODE_VERSION) < 0) {
    expect(() =>
      createSyncFn<AsyncWorkerFn>(workerMtsPath, {
        tsRunner: TsRunner.Node,
      }),
    ).toThrow('type stripping is not supported in this node version')
    return
  }

  expect(() =>
    createSyncFn<AsyncWorkerFn>(workerMtsPath, {
      tsRunner: TsRunner.Node,
      execArgv: [NO_STRIP_TYPES_FLAG],
    }),
  ).toThrow('type stripping is disabled explicitly')

  let syncFn = createSyncFn<AsyncWorkerFn>(workerJsPath)

  expect(syncFn(1)).toBe(1)
  expect(syncFn(2)).toBe(2)
  expect(syncFn(5)).toBe(5)

  syncFn = createSyncFn<AsyncWorkerFn>(workerMtsPath)
  expect(syncFn(1)).toBe(1)
  expect(syncFn(2)).toBe(2)
  expect(syncFn(5)).toBe(5)
})

testIf(process.allowedNodeEnvironmentFlags.has(NO_STRIP_TYPES_STABLE_FLAG))(
  'rejects the stable --no-strip-types flag explicitly',
  async () => {
    const { createSyncFn } = await import('synckit')

    // eslint-disable-next-line jest/no-standalone-expect
    expect(() =>
      createSyncFn<AsyncWorkerFn>(workerMtsPath, {
        tsRunner: TsRunner.Node,
        execArgv: [NO_STRIP_TYPES_STABLE_FLAG],
      }),
    ).toThrow('type stripping is disabled explicitly')
  },
)

test('unknown ts runner', async () => {
  const { createSyncFn } = await import('synckit')

  expect(() =>
    createSyncFn<AsyncWorkerFn>(path.resolve(_dirname, 'worker.js'), {
      // @ts-expect-error -- intended
      tsRunner: 'unknown',
    }),
  ).toThrowErrorMatchingInlineSnapshot(`"Unknown ts runner: unknown"`)
})
