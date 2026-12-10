import { account } from '../core'
import { useNetwork } from './useNetwork'
import { useRead } from './useRead'

export const useAccountView = (offset = 0, limit = 20, product) => {
  const { address } = useNetwork()
  return useRead('account', account, [address, offset, limit, product], Boolean(address))
}
