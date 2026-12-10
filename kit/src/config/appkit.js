import { createAppKit } from '@reown/appkit/react'
import { CHAINS } from './chains'
import { wagmiAdapter, projectId } from './wagmi'

export const appKit = createAppKit({
  adapters: [wagmiAdapter],
  networks: CHAINS,
  projectId,
  metadata: {
    name: 'Romul Protocol',
    description: 'Open rails for verifiable products on Arbitrum One',
    url: window.location.origin,
    icons: []
  },
  features: {
    analytics: false,
    onramp: false,
    swaps: false
  }
})
