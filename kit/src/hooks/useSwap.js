import { swap, swapWithPermit, addLiquidity, removeLiquidity, removeLiquidityWithPermit } from '../core'
import { useSend } from './useSend'

export const useSwap = () => {
  const { run, ...state } = useSend()
  return {
    ...state,
    swap: (tokenIn, tokenOut, amountIn, minOut, to, deadline) => run(swap, tokenIn, tokenOut, amountIn, minOut, to, deadline),
    swapWithPermit: (tokenIn, tokenOut, amountIn, minOut, to, deadline) =>
      run(swapWithPermit, tokenIn, tokenOut, amountIn, minOut, to, deadline),
    addLiquidity: (tokenA, tokenB, amountADesired, amountBDesired, amountAMin, amountBMin, to, deadline) =>
      run(addLiquidity, tokenA, tokenB, amountADesired, amountBDesired, amountAMin, amountBMin, to, deadline),
    removeLiquidity: (tokenA, tokenB, liquidity, amountAMin, amountBMin, to, deadline) =>
      run(removeLiquidity, tokenA, tokenB, liquidity, amountAMin, amountBMin, to, deadline),
    removeLiquidityWithPermit: (tokenA, tokenB, liquidity, amountAMin, amountBMin, to, deadline) =>
      run(removeLiquidityWithPermit, tokenA, tokenB, liquidity, amountAMin, amountBMin, to, deadline)
  }
}
