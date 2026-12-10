import { factoryInfo, factoryLimits, factoryAccess, profiles, symbolTaken, factoryProducts, factoryProductOf, productLocks, lockOf } from '../core'
import { useNetwork } from './useNetwork'
import { useRead } from './useRead'
import { useRomul } from './useRomul'

const useFactorySet = () => Boolean(useRomul().data?.addresses.productFactory)

export const useFactory = () => {
  const { address } = useNetwork()
  const set = useFactorySet()
  return {
    info: useRead('factoryInfo', factoryInfo, [], set),
    limits: useRead('factoryLimits', factoryLimits, [], set, { staleTime: Infinity }),
    profiles: useRead('profiles', profiles, [], set, { staleTime: Infinity }),
    access: useRead('factoryAccess', factoryAccess, [address], Boolean(set && address))
  }
}

export const useSymbolTaken = (symbol) => useRead('symbolTaken', symbolTaken, [symbol], Boolean(useFactorySet() && symbol))

export const useFactoryProducts = (offset = 0, limit = 20) => useRead('factoryProducts', factoryProducts, [offset, limit], useFactorySet())

export const useFactoryProduct = (token) => useRead('factoryProductOf', factoryProductOf, [token], Boolean(useFactorySet() && token))

export const useProductLocks = (token) => useRead('productLocks', productLocks, [token], Boolean(useFactorySet() && token))

export const useLock = (wallet, token) => useRead('lockOf', lockOf, [wallet, token], Boolean(wallet))
