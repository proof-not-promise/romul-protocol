import { tokenMeta, balanceOf, allowanceOf } from '../core'
import { useNetwork } from './useNetwork'
import { useRead } from './useRead'

export const useTokenMeta = (token) => useRead('tokenMeta', tokenMeta, [token], Boolean(token), { staleTime: Infinity })

export const useBalance = (token) => {
  const { address } = useNetwork()
  return useRead('balance', balanceOf, [token, address], Boolean(token && address))
}

export const useAllowance = (token, spender) => {
  const { address } = useNetwork()
  return useRead('allowance', allowanceOf, [token, address, spender], Boolean(token && address && spender))
}
