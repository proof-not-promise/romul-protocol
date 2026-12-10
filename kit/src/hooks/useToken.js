import { approve, signPermit } from '../core'
import { useSend } from './useSend'

export const useToken = (token) => {
  const { run, signer, romul, ...state } = useSend()
  return {
    ...state,
    approve: (spender, amount) => run(approve, token, spender, amount),
    signPermit: (spender, value, deadline) => signPermit({ romul, signer }, token, spender, value, deadline)
  }
}
