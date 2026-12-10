import { routerFees, feeFor } from '../core'
import { useNetwork } from './useNetwork'
import { useRead } from './useRead'

export const useRouterFees = (offset = 0, limit = 50) => useRead('routerFees', routerFees, [offset, limit])

export const useFeeFor = (tokenIn, tokenOut) => {
  const { address } = useNetwork()
  return useRead('feeFor', feeFor, [tokenIn, tokenOut, address], Boolean(tokenIn && tokenOut && address))
}
