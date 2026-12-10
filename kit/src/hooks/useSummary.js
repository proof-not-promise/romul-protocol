import { core, market, system } from '../core'
import { useRead } from './useRead'

export const useSummary = () => ({
  core: useRead('core', core, []),
  market: useRead('market', market, []),
  system: useRead('system', system, [])
})
