import { deposit, credit, claimVault } from '../core'
import { useSend } from './useSend'

export const useVaultWrite = () => {
  const { run, ...state } = useSend()
  return {
    ...state,
    deposit: (asset, amount) => run(deposit, asset, amount),
    credit: (asset, accounts, amounts) => run(credit, asset, accounts, amounts),
    claim: (asset) => run(claimVault, asset)
  }
}
