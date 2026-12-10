import { release } from '../core'
import { useSend } from './useSend'

export const useVesting = (wallet) => {
  const { run, ...state } = useSend()
  return {
    ...state,
    release: (token) => run(release, wallet, token)
  }
}
