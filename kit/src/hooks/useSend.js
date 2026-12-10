import { useCallback, useState } from 'react'
import { useInvalidate } from './useInvalidate'
import { useNetwork } from './useNetwork'
import { useRomul } from './useRomul'
import { useSigner } from './useSigner'

export const useSend = () => {
  const { data: romul } = useRomul()
  const { supported } = useNetwork()
  const signer = useSigner()
  const invalidate = useInvalidate()
  const [state, setState] = useState({ status: 'idle' })

  const run = useCallback(
    async (write, ...args) => {
      if (!romul || !signer || !supported) throw new Error('NotReady')
      const receipt = await write({ romul, signer, onStatus: setState }, ...args)
      invalidate()
      return receipt
    },
    [romul, signer, supported, invalidate]
  )

  return { ...state, ready: Boolean(romul && signer && supported), run, signer, romul }
}
