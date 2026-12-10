import { arbitrum, hardhat } from '@reown/appkit/networks'

const env = import.meta.env

export const CHAINS = [
  { ...arbitrum, lens: env.VITE_LENS_42161 || null, productLens: env.VITE_PRODUCT_LENS_42161 || null },
  { ...hardhat, name: 'Local', lens: env.VITE_LENS_31337 || null, productLens: env.VITE_PRODUCT_LENS_31337 || null }
]

export const chainById = (id) => CHAINS.find((chain) => chain.id === id) || null
