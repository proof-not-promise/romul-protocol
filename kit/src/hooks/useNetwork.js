import { useAccount, useChainId } from 'wagmi'
import { chainById } from '../config/chains'

export const useNetwork = () => {
  const { address, chainId: walletChainId, isConnected } = useAccount()
  const chainId = useChainId()
  const chain = chainById(chainId)
  return {
    address,
    isConnected,
    chainId,
    chain,
    walletChainId,
    supported: !isConnected || Boolean(chainById(walletChainId)),
    lens: chain?.lens ?? null,
    productLens: chain?.productLens ?? null
  }
}
