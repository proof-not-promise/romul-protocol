import { Contract, Signature, TypedDataEncoder, ZeroAddress } from 'ethers'
import { RomulToken, VestingWallet } from '../abi/index.js'
import { stakingAt } from './connect.js'
import { send } from './send.js'

const tokenAt = (w, address) => new Contract(address, RomulToken, w.signer)

const permitDomain = async (token, chainId) => {
  try {
    const domain = await token.eip712Domain()
    return { name: domain.name, version: domain.version, chainId: domain.chainId, verifyingContract: domain.verifyingContract }
  } catch {
    const domain = { name: await token.name(), version: '1', chainId, verifyingContract: await token.getAddress() }
    if (TypedDataEncoder.hashDomain(domain) !== (await token.DOMAIN_SEPARATOR())) throw new Error('PermitDomainUnknown')
    return domain
  }
}

export const signPermit = async (w, tokenAddress, spender, value, deadline) => {
  const token = tokenAt(w, tokenAddress)
  const owner = await w.signer.getAddress()
  const { chainId } = await w.signer.provider.getNetwork()
  const [domain, nonce] = await Promise.all([permitDomain(token, chainId), token.nonces(owner)])
  const types = {
    Permit: [
      { name: 'owner', type: 'address' },
      { name: 'spender', type: 'address' },
      { name: 'value', type: 'uint256' },
      { name: 'nonce', type: 'uint256' },
      { name: 'deadline', type: 'uint256' }
    ]
  }
  const signature = await w.signer.signTypedData(domain, types, { owner, spender, value, nonce, deadline })
  const { v, r, s } = Signature.from(signature)
  return { v, r, s }
}

export const approve = (w, token, spender, amount) => send(w, tokenAt(w, token), 'approve', [spender, amount])

export const open = (w, product, account, amount, termWeeks, parent = ZeroAddress) =>
  send(w, stakingAt(w.romul, product), 'open', [account, amount, termWeeks, parent])

export const openWithPermit = (w, product, account, amount, termWeeks, parent, deadline) => {
  const staking = stakingAt(w.romul, product)
  return send(w, staking, 'openWithPermit', async () => {
    const { v, r, s } = await signPermit(w, await staking.stakeToken(), product, amount, deadline)
    return [account, amount, termWeeks, parent, deadline, v, r, s]
  })
}

export const claimPosition = (w, product, id) => send(w, stakingAt(w.romul, product), 'claim', [id])

export const claimMany = (w, product, ids) => send(w, stakingAt(w.romul, product), 'claimMany', [ids])

export const fundRewards = (w, product, amount) => send(w, stakingAt(w.romul, product), 'fundRewards', [amount])

export const claimPartner = (w, product) => send(w, w.romul.contracts.marketing, 'claim', [product], 200n)

export const accrue = (w, account, product) => send(w, w.romul.contracts.marketing, 'accrue', [account, product])

export const accrueLevel = (w, account, product, level, until) =>
  send(w, w.romul.contracts.marketing, 'accrueLevel', [account, product, level, until])

export const fundMarketing = (w, product, amount) => send(w, w.romul.contracts.marketing, 'fundMarketing', [product, amount])

export const deposit = (w, asset, amount) => send(w, w.romul.contracts.vault, 'deposit', [asset, amount])

export const credit = (w, asset, accounts, amounts) => send(w, w.romul.contracts.vault, 'credit', [asset, accounts, amounts])

export const claimVault = (w, asset) => send(w, w.romul.contracts.vault, 'claim', [asset])

export const swap = (w, tokenIn, tokenOut, amountIn, minOut, to, deadline) =>
  send(w, w.romul.contracts.router, 'swapExactTokens', [tokenIn, tokenOut, amountIn, minOut, to, deadline])

export const swapWithPermit = (w, tokenIn, tokenOut, amountIn, minOut, to, deadline) =>
  send(w, w.romul.contracts.router, 'swapExactTokensWithPermit', async () => {
    const { v, r, s } = await signPermit(w, tokenIn, w.romul.addresses.router, amountIn, deadline)
    return [tokenIn, tokenOut, amountIn, minOut, to, deadline, v, r, s]
  })

export const addLiquidity = (w, tokenA, tokenB, amountADesired, amountBDesired, amountAMin, amountBMin, to, deadline) =>
  send(w, w.romul.contracts.router, 'addLiquidity', [tokenA, tokenB, amountADesired, amountBDesired, amountAMin, amountBMin, to, deadline])

export const removeLiquidity = (w, tokenA, tokenB, liquidity, amountAMin, amountBMin, to, deadline) =>
  send(w, w.romul.contracts.router, 'removeLiquidity', [tokenA, tokenB, liquidity, amountAMin, amountBMin, to, deadline])

export const removeLiquidityWithPermit = (w, tokenA, tokenB, liquidity, amountAMin, amountBMin, to, deadline) =>
  send(w, w.romul.contracts.router, 'removeLiquidityWithPermit', async () => {
    const pair = await w.romul.contracts.router.protocolPair(tokenA, tokenB)
    const { v, r, s } = await signPermit(w, pair, w.romul.addresses.router, liquidity, deadline)
    return [tokenA, tokenB, liquidity, amountAMin, amountBMin, to, deadline, v, r, s]
  })

export const release = (w, wallet, token) => {
  const vesting = new Contract(wallet, VestingWallet, w.signer)
  return token ? send(w, vesting, 'release(address)', [token]) : send(w, vesting, 'release()', [])
}

export const createProduct = async (w, params) => {
  const factory = w.romul.contracts.productFactory
  if (!factory) throw new Error('ProductFactoryNotSet')
  return send(w, factory, 'create', [params])
}

export const createdProduct = (romul, receipt) => {
  const factory = romul.contracts.productFactory
  if (!factory || !receipt) return null
  for (const log of receipt.logs) {
    if (log.address.toLowerCase() !== factory.target.toLowerCase()) continue
    const parsed = factory.interface.parseLog(log)
    if (parsed?.name === 'ProductCreated') {
      const { creator, token, pair, staking } = parsed.args
      return { creator, token, pair, staking }
    }
  }
  return null
}
