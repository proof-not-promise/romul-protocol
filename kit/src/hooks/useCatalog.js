import { catalog, termRates, allPositions, levelSums, chainNow, stakingStats } from '../core'
import { useNetwork } from './useNetwork'
import { useRead } from './useRead'

export const useCatalog = (extra = [], enabled = true) => useRead('catalog', catalog, [extra], enabled, { staleTime: 300_000 })

const termsKey = (product) =>
  product && typeof product === 'object'
    ? { address: product.address, genesis: String(product.genesis), minWeeks: Number(product.minWeeks), maxWeeks: Number(product.maxWeeks) }
    : product

export const useTermRates = (product, enabled = true) => useRead('termRates', termRates, [termsKey(product)], Boolean(product && enabled))

export const useAllPositions = (product) => {
  const { address } = useNetwork()
  return useRead('allPositions', allPositions, [product, address], Boolean(product && address))
}

export const useLevelSums = (product, counts) => {
  const { address } = useNetwork()
  const list = (counts || []).map(String)
  return useRead('levelSums', levelSums, [product, address, list], Boolean(product && address && counts))
}

export const useChainNow = () => useRead('chainNow', chainNow, [], true, { refetchInterval: 60_000 })

export const useStakingStats = (product) => useRead('stakingStats', stakingStats, [product], Boolean(product))
