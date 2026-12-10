import { useQuery } from '@tanstack/react-query'
import { useNetwork } from './useNetwork'
import { useRomul } from './useRomul'

export const useRead = (name, read, args, enabled = true, options = {}) => {
  const { chainId, lens } = useNetwork()
  const { data: romul } = useRomul()
  return useQuery({
    queryKey: ['romul', chainId, lens, name, ...args],
    queryFn: () => read(romul, ...args),
    enabled: Boolean(romul) && enabled,
    ...options
  })
}
