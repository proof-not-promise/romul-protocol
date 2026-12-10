import { Contract } from 'ethers'
import { Staking } from '../abi/index.js'
import { named } from './call.js'

const SOURCES = ['token', 'marketing', 'staking', 'vault', 'router', 'pair', 'productFactory']

const queues = new WeakMap()

const queued = (provider, task) => {
  const next = (queues.get(provider) || Promise.resolve()).then(task, task)
  queues.set(provider, next)
  return next
}

export const watch = (romul, onEvents, products = []) => {
  const provider = romul.runner
  const byAddress = new Map(
    SOURCES.filter((key) => romul.contracts[key]).map((key) => [romul.contracts[key].target.toLowerCase(), romul.contracts[key]])
  )
  for (const address of products || []) {
    const key = address.toLowerCase()
    if (!byAddress.has(key)) byAddress.set(key, new Contract(address, Staking, provider))
  }
  let last = null
  let seen = null
  let busy = false

  const decode = (log) => {
    const contract = byAddress.get(log.address.toLowerCase())
    const parsed = contract.interface.parseLog(log)
    return {
      address: log.address,
      name: parsed?.name ?? null,
      args: parsed ? named(parsed.fragment.inputs, parsed.args) : null,
      blockNumber: log.blockNumber,
      transactionHash: log.transactionHash
    }
  }

  const onBlock = async (block) => {
    seen = seen === null ? block : Math.max(seen, block)
    if (busy) return
    busy = true
    try {
      for (;;) {
        const toBlock = seen
        const fromBlock = last === null ? toBlock : last + 1
        if (fromBlock > toBlock) return
        const logs = await provider.getLogs({ address: [...byAddress.keys()], fromBlock, toBlock })
        last = toBlock
        if (logs.length) onEvents(logs.map(decode))
      }
    } catch {
      return
    } finally {
      busy = false
    }
  }

  let active = true
  queued(provider, () => (active ? provider.on('block', onBlock) : undefined))
  return () => {
    active = false
    queued(provider, () => provider.off('block', onBlock))
  }
}
