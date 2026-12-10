import { products, product } from '../core'
import { useRead } from './useRead'

export const useProducts = (offset = 0, limit = 20) => useRead('products', products, [offset, limit])

export const useProduct = (address) => useRead('product', product, [address], Boolean(address))
