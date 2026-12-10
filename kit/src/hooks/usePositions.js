import { positions } from '../core'
import { useNetwork } from './useNetwork'
import { useRead } from './useRead'

export const usePositions = (product, offset = 0, limit = 20) => {
  const { address } = useNetwork()
  return useRead('positions', positions, [product, address, offset, limit], Boolean(product && address))
}
