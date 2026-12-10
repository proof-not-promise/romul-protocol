import { useCallback } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useNetwork } from './useNetwork'

export const useInvalidate = () => {
  const queryClient = useQueryClient()
  const { chainId, lens } = useNetwork()
  return useCallback(
    () => queryClient.invalidateQueries({ queryKey: ['romul', chainId, lens], predicate: (query) => query.queryKey.length > 3 }),
    [queryClient, chainId, lens]
  )
}
