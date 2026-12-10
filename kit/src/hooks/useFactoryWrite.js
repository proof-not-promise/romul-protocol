import { createProduct } from '../core'
import { useSend } from './useSend'

export const useFactoryWrite = () => {
  const { run, ...state } = useSend()
  return {
    ...state,
    create: (params) => run(createProduct, params)
  }
}
