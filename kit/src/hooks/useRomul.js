import { useQuery } from '@tanstack/react-query'
import { JsonRpcProvider } from 'ethers'
import { connect } from '../core'
import { useNetwork } from './useNetwork'

const providers = new Map()

const providerFor = (chain) => {
  if (!providers.has(chain.id)) {
    providers.set(chain.id, new JsonRpcProvider(chain.rpcUrls.default.http[0], chain.id, { staticNetwork: true }))
  }
  return providers.get(chain.id)
}

export const useRomul = () => {
  const { chain, lens } = useNetwork()
  return useQuery({
    queryKey: ['romul', chain?.id, lens],
    queryFn: () => connect(providerFor(chain), lens, chain.productLens),
    enabled: Boolean(chain && lens),
    staleTime: Infinity
  })
}
