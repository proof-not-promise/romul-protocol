import { WagmiAdapter } from '@reown/appkit-adapter-wagmi'
import { http } from 'wagmi'
import { CHAINS } from './chains'

export const projectId = import.meta.env.VITE_APPKIT_PROJECT_ID || ''

export const wagmiAdapter = new WagmiAdapter({
  networks: CHAINS,
  projectId,
  transports: Object.fromEntries(CHAINS.map((chain) => [chain.id, http(chain.rpcUrls.default.http[0])]))
})

export const wagmiConfig = wagmiAdapter.wagmiConfig
