import { levels, claimableOf, marks, downlineCounts, downlineAt } from '../core'
import { useNetwork } from './useNetwork'
import { useRead } from './useRead'

export const usePartner = (product) => {
  const { address } = useNetwork()
  return {
    levels: useRead('levels', levels, [address, product], Boolean(address && product)),
    claimableOf: useRead('claimableOf', claimableOf, [address, product], Boolean(address && product))
  }
}

export const useMarks = (product, level, enabled = true) => {
  const { address } = useNetwork()
  return useRead('marks', marks, [product, address, level], Boolean(enabled && address && product && level))
}

export const useDownlineCounts = (maxDepth = 20, product) => {
  const { address } = useNetwork()
  return useRead('downlineCounts', downlineCounts, product ? [address, maxDepth, product] : [address, maxDepth], Boolean(address))
}

export const useDownline = (product, level, offset = 0, limit = 20, enabled = true) => {
  const { address } = useNetwork()
  return useRead('downlineAt', downlineAt, [address, level, offset, limit, product], Boolean(enabled && address && product && level))
}
