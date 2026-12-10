import { Contract, ZeroAddress } from 'ethers'
import { Lens, VaultLens, ProductLens, ProductFactory, RomulToken, Marketing, Staking, Vault, Router, UniswapV2Pair } from '../abi/index.js'
import { call } from './call.js'

export const stakingAt = (romul, address) => new Contract(address, Staking, romul.runner)

export const connect = async (runner, lensAddress, productLensAddress = null) => {
  const lens = new Contract(lensAddress, Lens, runner)
  const core = await call(lens, 'core')
  const vault = new Contract(core.vault, Vault, runner)
  const dai = await vault.dai()
  const productFactory = core.marketingFactory === ZeroAddress ? null : core.marketingFactory
  return {
    runner,
    core,
    addresses: {
      lens: lensAddress,
      vaultLens: core.vaultLens,
      productLens: productLensAddress || null,
      productFactory,
      token: core.token,
      marketing: core.marketing,
      staking: core.staking,
      keyStaking: core.keyStaking,
      pair: core.pair,
      pairFactory: core.pairFactory,
      router: core.router,
      vault: core.vault,
      dai
    },
    contracts: {
      lens,
      vaultLens: new Contract(core.vaultLens, VaultLens, runner),
      productLens: productLensAddress ? new Contract(productLensAddress, ProductLens, runner) : null,
      productFactory: productFactory ? new Contract(productFactory, ProductFactory, runner) : null,
      token: new Contract(core.token, RomulToken, runner),
      marketing: new Contract(core.marketing, Marketing, runner),
      staking: new Contract(core.staking, Staking, runner),
      pair: new Contract(core.pair, UniswapV2Pair, runner),
      router: new Contract(core.router, Router, runner),
      vault
    }
  }
}
