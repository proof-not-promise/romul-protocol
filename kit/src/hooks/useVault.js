import { vaultOf, cellsOf, vaultHeld, receivedOf, valueDai, accepts } from '../core'
import { useNetwork } from './useNetwork'
import { useRead } from './useRead'

export const useVault = (offset = 0, limit = 20) => {
  const { address } = useNetwork()
  return {
    vaultOf: useRead('vaultOf', vaultOf, [address, offset, limit], Boolean(address)),
    cellsOf: useRead('cellsOf', cellsOf, [address, offset, limit], Boolean(address)),
    vaultHeld: useRead('vaultHeld', vaultHeld, [offset, limit]),
    receivedOf: useRead('receivedOf', receivedOf, [address], Boolean(address))
  }
}

export const useValueDai = (asset, amount) => useRead('valueDai', valueDai, [asset, amount], Boolean(asset && amount !== undefined && amount !== null))

export const useAccepts = (asset) => useRead('accepts', accepts, [asset], Boolean(asset))
