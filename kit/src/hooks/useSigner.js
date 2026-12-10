import { useMemo } from 'react'
import { BrowserProvider, JsonRpcSigner } from 'ethers'
import { useConnectorClient } from 'wagmi'

export const useSigner = () => {
  const { data: client } = useConnectorClient()
  return useMemo(() => {
    if (!client) return null
    const provider = new BrowserProvider(client.transport, { chainId: client.chain.id, name: client.chain.name })
    return new JsonRpcSigner(provider, client.account.address)
  }, [client])
}
