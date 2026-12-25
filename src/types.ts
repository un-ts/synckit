import type { MessagePort, Transferable } from 'node:worker_threads'

import type { TsRunner } from './constants.ts'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnyFn<R = any, T extends any[] = any[]> = (...args: T) => R

export type Syncify<T extends AnyFn> = (
  ...args: Parameters<T>
) => Awaited<ReturnType<T>>

export type ValueOf<T> = T[keyof T]

export interface MainToWorkerMessage<T extends unknown[]> {
  id: number
  args: T
}

export interface MainToWorkerCommandMessage {
  id: number
  cmd: string
}

export interface WorkerData {
  sharedBufferView: Int32Array
  workerPort: MessagePort
}

/**
 * A worker's answer to one request: either a result or a failure. The failure arm requires
 * `error`, because an optional property cannot express a reason that is present but `undefined`,
 * and key presence is what the caller tests.
 */
export type DataMessage<T> =
  | {
      error: unknown
      properties?: object
    }
  | {
      result: T
    }

export interface StdioChunk {
  type: 'stderr' | 'stdout'
  chunk: Uint8Array | string
  encoding: BufferEncoding
}

export type WorkerToMainMessage<T> = DataMessage<T> & {
  id: number
  stdio: StdioChunk[]
}

/**
 * Reported by the worker's preload for a failure it caught — normally a failure to load the
 * module, but also one that only surfaces later, after a top-level `await` — or for the worker
 * exiting, which no call can survive either.
 *
 * It carries a marker instead of a request id: such a failure happens before any request
 * exists (or while one is in flight), and a magic id would be indistinguishable from an
 * outdated response.
 */
export interface WorkerFailureMessage {
  /** Set by the preload rather than by a request. */
  workerFailure: true
  error: unknown
  properties?: object
}

export interface PackageJson {
  type?: 'commonjs' | 'module'
}

export interface SynckitOptions {
  execArgv?: string[]
  timeout?: number
  transferList?: Transferable[]
  tsRunner?: TsRunner
}
