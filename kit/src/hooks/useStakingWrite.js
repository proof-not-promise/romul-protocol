import { open, openWithPermit, claimPosition, claimMany, fundRewards } from '../core'
import { useSend } from './useSend'

export const useStakingWrite = (product) => {
  const { run, ...state } = useSend()
  return {
    ...state,
    open: (account, amount, termWeeks, parent) => run(open, product, account, amount, termWeeks, parent),
    openWithPermit: (account, amount, termWeeks, parent, deadline) => run(openWithPermit, product, account, amount, termWeeks, parent, deadline),
    claim: (id) => run(claimPosition, product, id),
    claimMany: (ids) => run(claimMany, product, ids),
    fundRewards: (amount) => run(fundRewards, product, amount)
  }
}
