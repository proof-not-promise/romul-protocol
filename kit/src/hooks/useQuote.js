import { ZeroAddress } from 'ethers'
import { quote } from '../core'
import { useNetwork } from './useNetwork'
import { useRead } from './useRead'

export const useQuote = (tokenIn, tokenOut, amountIn) => {
  const { address } = useNetwork()
  return useRead('quote', quote, [tokenIn, tokenOut, amountIn, address ?? ZeroAddress], Boolean(tokenIn && tokenOut && amountIn))
}
