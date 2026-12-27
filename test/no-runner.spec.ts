import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { jest } from '@jest/globals'

jest.unstable_mockModule('@pkgr/core', () => {
  const actual = jest.requireActual<typeof import('@pkgr/core')>('@pkgr/core')
  return { ...actual, isPkgAvailable: () => false }
})

test('reports a missing TypeScript runner', async () => {
  const nodeVersion = process.versions.node
  Object.defineProperty(process.versions, 'node', { value: '18.18.0' })
  try {
    jest.resetModules()
    const { setupTsRunner } = await import('synckit')
    expect(() =>
      setupTsRunner(
        path.resolve(path.dirname(fileURLToPath(import.meta.url)), 'worker.ts'),
      ),
    ).toThrow('No ts runner specified, ts worker path is not supported')
  } finally {
    Object.defineProperty(process.versions, 'node', { value: nodeVersion })
  }
})
