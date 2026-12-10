import { ZeroAddress } from 'ethers'
import { estimate } from '../core'
import { useNetwork } from './useNetwork'
import { useRead } from './useRead'

export const useEstimate = (tokenIn, tokenOut, amountIn) => {
  const { address } = useNetwork()
  return useRead('estimate', estimate, [tokenIn, tokenOut, amountIn, address ?? ZeroAddress], Boolean(tokenIn && tokenOut && amountIn))
}
