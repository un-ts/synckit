import { fileURLToPath } from 'node:url'

import { _dirname } from './helpers.js'

import { extractProperties, isFile } from 'synckit'

describe('utils', () => {
  test('isFile', () => {
    expect(isFile(_dirname)).toBe(false)
    expect(isFile('non-existed')).toBe(false)
    expect(isFile(fileURLToPath(import.meta.url))).toBe(true)
  })

  test('extractProperties', () => {
    expect(extractProperties()).toBeUndefined()
    expect(extractProperties({})).toEqual({})
    expect(extractProperties(new Error('message'))).toEqual({})
    expect(
      extractProperties(
        Object.assign(new Error('message'), {
          code: 'CODE',
        }),
      ),
    ).toEqual({
      code: 'CODE',
    })
  })
})
