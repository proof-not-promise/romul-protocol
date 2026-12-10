import { Interface } from 'ethers'
import * as abis from '../abi/index.js'
import { named } from './call.js'

const fragments = new Map()
for (const abi of Object.values(abis)) {
  for (const item of abi) {
    if (item.type !== 'error') continue
    const key = `${item.name}(${item.inputs.map((input) => input.type).join(',')})`
    if (!fragments.has(key)) fragments.set(key, item)
  }
}

const errors = new Interface([...fragments.values()])

const revertData = (error, depth = 0) => {
  if (!error || typeof error !== 'object' || depth > 5) return null
  for (const key of ['data', 'result']) {
    if (typeof error[key] === 'string' && /^0x[0-9a-fA-F]{8}/.test(error[key])) return error[key]
  }
  for (const key of ['data', 'error', 'info', 'cause']) {
    const inner = revertData(error[key], depth + 1)
    if (inner) return inner
  }
  return null
}

export const decodeError = (error) => {
  const data = revertData(error)
  const parsed = data ? errors.parseError(data) : null
  if (!parsed) return { name: error?.code ?? 'Error', args: {}, data, message: error?.shortMessage ?? error?.message ?? String(error) }
  return { name: parsed.name, args: named(parsed.fragment.inputs, parsed.args), data, message: parsed.signature }
}

export class TxError extends Error {
  constructor(revert, cause) {
    super(revert.name)
    this.name = 'TxError'
    this.revert = revert
    this.cause = cause
  }
}
