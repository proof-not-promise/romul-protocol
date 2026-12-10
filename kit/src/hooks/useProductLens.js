import { productLensInfo, productOf, productPage, productMarket, productBalances } from '../core'
import { useNetwork } from './useNetwork'
import { useRead } from './useRead'

export const useProductLensInfo = () => {
  const { productLens } = useNetwork()
  return useRead('productLensInfo', productLensInfo, [], Boolean(productLens), { staleTime: Infinity })
}

export const useProductOf = (product) => {
  const { productLens } = useNetwork()
  return useRead('productOf', productOf, [product], Boolean(productLens && product))
}

export const useProductPage = (offset = 0, limit = 50) => {
  const { productLens } = useNetwork()
  return useRead('productPage', productPage, [offset, limit], Boolean(productLens))
}

export const useProductMarket = (product) => {
  const { productLens } = useNetwork()
  return useRead('productMarket', productMarket, [product], Boolean(productLens && product))
}

export const useProductBalances = (product) => {
  const { address, productLens } = useNetwork()
  return useRead('productBalances', productBalances, [product, address], Boolean(productLens && product && address))
}
