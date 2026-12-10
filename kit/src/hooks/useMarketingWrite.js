import { claimPartner, accrue, fundMarketing } from '../core'
import { useSend } from './useSend'

export const useMarketingWrite = (product) => {
  const { run, ...state } = useSend()
  return {
    ...state,
    claim: () => run(claimPartner, product),
    accrue: (account) => run(accrue, account, product),
    fundMarketing: (amount) => run(fundMarketing, product, amount)
  }
}
