import { Contract, ZeroAddress } from 'ethers'
import { RomulToken, UniswapV2Pair, VestingWallet } from '../abi/index.js'
import { call } from './call.js'
import { stakingAt } from './connect.js'
import { decodeError } from './errors.js'

const EXTERNAL = 0
const DAI = 1
const ROMUL = 2
const PRODUCT = 3

const same = (a, b) => a.toLowerCase() === b.toLowerCase()

export const core = ({ contracts }) => call(contracts.lens, 'core')

export const market = ({ contracts }) => call(contracts.lens, 'market')

export const system = ({ contracts }) => call(contracts.lens, 'system')

export const account = async ({ contracts, addresses }, who, offset = 0, limit = 20, product = addresses.staking) => {
  const { a, totalPositions } = await call(contracts.lens, 'account', product, who, offset, limit)
  return { ...a, totalPositions }
}

export const products = ({ contracts }, offset = 0, limit = 20) => call(contracts.lens, 'products', offset, limit)

export const product = async (romul, address) => {
  const { marketing, lens } = romul.contracts
  const staking = stakingAt(romul, address)
  const [terms, token, budget, stakeToken, rewardToken, genesis, maxRateBp, minWeeks, maxWeeks, minAmount, rates, multipliers] =
    await Promise.all([
      call(marketing, 'product', address),
      call(marketing, 'productToken', address),
      call(lens, 'budgetOf', address),
      call(staking, 'stakeToken'),
      call(staking, 'rewardToken'),
      call(staking, 'genesis'),
      call(staking, 'maxRateBp'),
      call(staking, 'minWeeks'),
      call(staking, 'maxWeeks'),
      call(staking, 'minAmount'),
      call(staking, 'rateTable'),
      call(staking, 'multipliers')
    ])
  return { address, ...terms, token, budget, stakeToken, rewardToken, genesis, maxRateBp, minWeeks, maxWeeks, minAmount, rates, multipliers }
}

export const quote = ({ contracts }, tokenIn, tokenOut, amountIn, who) =>
  call(contracts.lens, 'quote', tokenIn, tokenOut, amountIn, who)

const levelOf = async (router, romul, dai, token) => {
  if (same(token, dai)) return { level: DAI, pair: null }
  if (same(token, romul)) return { level: ROMUL, pair: null }
  const pair = await router.protocolPair(token, romul)
  return pair === ZeroAddress ? { level: EXTERNAL, pair: null } : { level: PRODUCT, pair }
}

export const route = async ({ contracts, addresses }, tokenIn, tokenOut) => {
  if (same(tokenIn, tokenOut)) return null
  const { router } = contracts
  const [romul, dai, adapter] = await Promise.all([router.romul(), router.dai(), router.adapter()])
  const [a, b] = await Promise.all([levelOf(router, romul, dai, tokenIn), levelOf(router, romul, dai, tokenOut)])
  const path = [tokenIn]
  if (a.level === b.level) {
    path.push(a.level === EXTERNAL ? dai : romul)
  } else {
    for (let level = a.level; level !== b.level; ) {
      level = level < b.level ? level + 1 : level - 1
      if (level !== b.level) path.push(level === DAI ? dai : romul)
    }
  }
  path.push(tokenOut)
  const legs = path.slice(1).map((_, i) => {
    const first = i === 0
    const last = i === path.length - 2
    if ((first && a.level === EXTERNAL) || (last && b.level === EXTERNAL)) return { adapter: true, place: adapter }
    if (first && a.level === PRODUCT) return { adapter: false, place: a.pair }
    if (last && b.level === PRODUCT) return { adapter: false, place: b.pair }
    return { adapter: false, place: addresses.pair }
  })
  if (legs.some((leg) => leg.adapter && leg.place === ZeroAddress)) return null
  return { path, legs }
}

const decimalsOf = (runner, token) => new Contract(token, RomulToken, runner).decimals()

const pairOut = async (runner, pairAddress, tokenIn, amountIn) => {
  const pair = new Contract(pairAddress, UniswapV2Pair, runner)
  const [token0, [r0, r1]] = await Promise.all([pair.token0(), pair.getReserves()])
  const [reserveIn, reserveOut] = same(token0, tokenIn) ? [r0, r1] : [r1, r0]
  if (reserveIn === 0n || reserveOut === 0n) return null
  const withFee = amountIn * 997n
  return (withFee * reserveOut) / (reserveIn * 1000n + withFee)
}

export const estimate = async (romul, tokenIn, tokenOut, amountIn, who) => {
  const [quoted, found] = await Promise.all([quote(romul, tokenIn, tokenOut, amountIn, who), route(romul, tokenIn, tokenOut)])
  const { feeBp } = quoted
  const path = found ? found.path : []
  if (quoted.amountOut > 0n) return { amountOut: quoted.amountOut, feeBp, path, estimated: false }
  if (!found) return { amountOut: null, feeBp, path, estimated: false }
  let amountOut = amountIn - (amountIn * BigInt(feeBp)) / 10_000n
  for (const [i, leg] of found.legs.entries()) {
    const [x, y] = [path[i], path[i + 1]]
    if (leg.adapter) {
      const [dIn, dOut] = (await Promise.all([decimalsOf(romul.runner, x), decimalsOf(romul.runner, y)])).map(Number)
      amountOut = dIn >= dOut ? amountOut / 10n ** BigInt(dIn - dOut) : amountOut * 10n ** BigInt(dOut - dIn)
    } else {
      amountOut = await pairOut(romul.runner, leg.place, x, amountOut)
      if (amountOut === null) return { amountOut: null, feeBp, path, estimated: false }
    }
  }
  return { amountOut, feeBp, path, estimated: found.legs.some((leg) => leg.adapter) }
}

export const claimable = (romul, product, id) => call(stakingAt(romul, product), 'claimable', id)

export const positions = async (romul, product, who, offset = 0, limit = 20) => {
  const staking = stakingAt(romul, product)
  const { page, total } = await call(staking, 'positionsOf', who, offset, limit)
  const rows = await Promise.all(
    page.map(async (id) => {
      const [position, pending] = await Promise.all([call(staking, 'position', id), call(staking, 'claimable', id)])
      return { id, ...position, claimable: pending }
    })
  )
  return { rows, total }
}

export const levels = ({ contracts }, who, product) => call(contracts.marketing, 'levelsOf', who, product)

export const downlineCounts = ({ contracts, addresses }, who, maxDepth = 20, product = addresses.staking) =>
  call(contracts.lens, 'downlineCounts', product, who, maxDepth)

export const downlineAt = ({ contracts, addresses }, who, level, offset = 0, limit = 20, product = addresses.staking) =>
  call(contracts.lens, 'downlineAt', product, who, level, offset, limit)

export const downlineStaked = ({ contracts }, product, who, level, offset = 0, limit = 200) =>
  call(contracts.lens, 'downlineStaked', product, who, level, offset, limit)

export const marks = ({ contracts }, product, who, level) => call(contracts.lens, 'marks', product, who, level)

export const stakingStats = ({ contracts }, product) => call(contracts.lens, 'stakingStats', product)

export const vaultOf = async ({ contracts }, who, offset = 0, limit = 20) => {
  const { v, total } = await call(contracts.vaultLens, 'vaultOf', who, offset, limit)
  return { ...v, total }
}

export const cellsOf = ({ contracts }, who, offset = 0, limit = 20) => call(contracts.vaultLens, 'cellsOf', who, offset, limit)

export const vaultHeld = ({ contracts }, offset = 0, limit = 20) => call(contracts.vaultLens, 'vaultHeld', offset, limit)

export const receivedOf = ({ contracts }, who) => call(contracts.vaultLens, 'receivedOf', who)

export const claimableOf = ({ contracts }, who, product) => call(contracts.marketing, 'claimableOf', who, product)

export const valueDai = ({ contracts }, asset, amount) => call(contracts.vaultLens, 'valueDai', asset, amount)

export const accepts = ({ contracts }, asset) => call(contracts.vault, 'accepts', asset)

export const routerFees = async ({ contracts }, offset = 0, limit = 50) => {
  const { router } = contracts
  const [maxFeeBp, defaultFeeBpPartners, defaultFeeBpOthers, feeRecipient, { page, total }] = await Promise.all([
    call(router, 'MAX_FEE_BP'),
    call(router, 'defaultFeeBp', true),
    call(router, 'defaultFeeBp', false),
    call(router, 'feeRecipient'),
    call(router, 'feeEntries', offset, limit)
  ])
  return { maxFeeBp, defaultFeeBpPartners, defaultFeeBpOthers, feeRecipient, entries: page, total }
}

export const feeBp = ({ contracts }, tokenIn, tokenOut, forPartners) => call(contracts.router, 'feeBp', tokenIn, tokenOut, forPartners)

export const feeFor = ({ contracts }, tokenIn, tokenOut, account) => call(contracts.router, 'feeFor', tokenIn, tokenOut, account)

const tokenCache = new Map()

export const tokenMeta = async (romul, address) => {
  const key = address.toLowerCase()
  if (!tokenCache.has(key)) {
    const token = new Contract(address, RomulToken, romul.runner)
    tokenCache.set(
      key,
      Promise.all([token.symbol(), token.decimals()]).then(([symbol, decimals]) => ({ address, symbol, decimals: Number(decimals) }))
    )
  }
  return tokenCache.get(key)
}

export const balanceOf = (romul, token, who) => new Contract(token, RomulToken, romul.runner).balanceOf(who)

export const allowanceOf = (romul, token, owner, spender) => new Contract(token, RomulToken, romul.runner).allowance(owner, spender)

export const chainNow = async (romul) => (await romul.runner.getBlock('latest')).timestamp

export const rateForTerm = (romul, product, termWeeks) => call(stakingAt(romul, product), 'rateForTerm', termWeeks)

export const multiplierAt = (romul, product, week) => call(stakingAt(romul, product), 'multiplierAt', week)

const termsOf = async (romul, address) => {
  const staking = stakingAt(romul, address)
  const [genesis, minWeeks, maxWeeks] = await Promise.all([staking.genesis(), staking.minWeeks(), staking.maxWeeks()])
  return { address, genesis, minWeeks, maxWeeks }
}

export const termRates = async (romul, product) => {
  const terms = typeof product === 'string' ? await termsOf(romul, product) : product
  const staking = stakingAt(romul, terms.address)
  const block = await romul.runner.getBlock('latest')
  const week = Math.floor((block.timestamp - Number(terms.genesis)) / (7 * 24 * 3600))
  const multiplier = await staking.multiplierAt(week < 0 ? 0 : week)
  const weeks = []
  for (let w = Number(terms.minWeeks); w <= Number(terms.maxWeeks); w += 1) weeks.push(w)
  const rates = await Promise.all(weeks.map((w) => staking.rateForTerm(w)))
  return {
    now: block.timestamp,
    multiplier: Number(multiplier),
    terms: weeks.map((w, i) => ({ weeks: w, rateBp: Math.floor((Number(rates[i]) * Number(multiplier)) / 10000) }))
  }
}

export const allPositions = async (romul, product, who) => {
  const rows = []
  let offset = 0
  for (;;) {
    const { rows: page, total } = await positions(romul, product, who, offset, 50)
    rows.push(...page)
    offset += page.length
    if (!page.length || offset >= Number(total)) break
  }
  return rows
}

export const levelSums = (romul, product, who, counts, step = 200) =>
  Promise.all(
    counts.map(async (count, i) => {
      let total = 0n
      for (let offset = 0; offset < Number(count); offset += step) total += await downlineStaked(romul, product, who, i + 1, offset, step)
      return total
    })
  )

export const resolveParent = async ({ contracts }, self, registered, parent) => {
  if (registered || !parent || same(parent, self)) return ZeroAddress
  const [isRegistered, isPartner] = await Promise.all([contracts.marketing.isRegistered(parent), contracts.marketing.isPartner(parent)])
  return isRegistered && isPartner ? parent : ZeroAddress
}

const productLensOf = ({ contracts }) => {
  if (!contracts.productLens) throw new Error('ProductLensNotSet')
  return contracts.productLens
}

export const productLensInfo = async (romul) => {
  const lens = productLensOf(romul)
  const [marketingContract, router, MAX_PAGE] = await Promise.all([call(lens, 'marketingContract'), call(lens, 'router'), call(lens, 'MAX_PAGE')])
  return { marketingContract, router, MAX_PAGE }
}

export const productOf = async (romul, product) => call(productLensOf(romul), 'productOf', product)

export const productPage = async (romul, offset = 0, limit = 50) => call(productLensOf(romul), 'productPage', offset, limit)

export const productMarket = async (romul, product) => call(productLensOf(romul), 'productMarket', product)

export const productBalances = async (romul, product, who) => call(productLensOf(romul), 'productBalances', product, who)

const allProductRows = async (romul) => {
  const rows = []
  let offset = 0
  for (;;) {
    const { rows: page, total } = await productPage(romul, offset, 50)
    rows.push(...page)
    offset += page.length
    if (!page.length || offset >= Number(total)) return rows
  }
}

const fromRow = async (romul, row) => {
  const stake = { address: row.stakeToken, symbol: row.symbol, decimals: Number(row.decimals) }
  const [reward, multipliers] = await Promise.all([
    same(row.rewardToken, row.stakeToken) ? stake : tokenMeta(romul, row.rewardToken),
    call(stakingAt(romul, row.staking), 'multipliers')
  ])
  const budget = { budget: row.budget, reserved: row.reserved, paid: row.paid }
  return { ...row, address: row.staking, isProduct: true, token: row.rewardToken, budget, multipliers, stake, reward }
}

export const catalog = async (romul, extra = []) => {
  const root = romul.addresses.staking
  const lensRows = romul.contracts.productLens ? await allProductRows(romul) : null
  const registered = new Map(
    (lensRows || (await call(romul.contracts.lens, 'products', 0, 200)).page.map((staking) => ({ staking }))).map((row) => [row.staking.toLowerCase(), row])
  )
  const wanted = [root, ...extra].filter(
    (a, i, all) => registered.has(a.toLowerCase()) && all.findIndex((b) => same(a, b)) === i
  )
  return Promise.all(
    wanted.map(async (address) => {
      const isRoot = same(address, root)
      if (lensRows) {
        const p = await fromRow(romul, registered.get(address.toLowerCase()))
        return { ...p, hasProgram: p.shareBp.some((bp) => Number(bp) > 0), isRoot }
      }
      const p = await product(romul, address)
      const [stake, reward] = await Promise.all([tokenMeta(romul, p.stakeToken), tokenMeta(romul, p.rewardToken)])
      return { ...p, stake, reward, hasProgram: p.shareBp.some((bp) => Number(bp) > 0), isRoot }
    })
  )
}

const factoryOf = ({ contracts }) => {
  if (!contracts.productFactory) throw new Error('ProductFactoryNotSet')
  return contracts.productFactory
}

const FACTORY_ADDRESSES = ['romul', 'dai', 'basePair', 'pairFactory', 'marketing', 'rootStaking', 'vault', 'treasury', 'deployer']

const FACTORY_LIMITS = ['MIN_SUPPLY', 'MAX_SUPPLY', 'MIN_RATE_BP', 'MAX_RATE_BP', 'MAX_LOCKS', 'MAX_LOCK_YEARS', 'PROTOCOL_BP', 'MIN_ENTRY_DAI', 'MIN_REWARDS_BP', 'LOAD_BP', 'CREATOR_K', 'YEAR']

const readAll = async (contract, names) => Object.fromEntries(await Promise.all(names.map(async (name) => [name, await call(contract, name)])))

export const factoryInfo = async (romul) => {
  const factory = factoryOf(romul)
  const [addresses, isOpen, productCount] = await Promise.all([readAll(factory, FACTORY_ADDRESSES), call(factory, 'isOpen'), call(factory, 'productCount')])
  return { address: factory.target, ...addresses, isOpen, productCount }
}

export const factoryLimits = async (romul) => readAll(factoryOf(romul), FACTORY_LIMITS)

export const factoryAccess = async (romul, who) => {
  const factory = factoryOf(romul)
  const [isOpen, isTeam] = await Promise.all([call(factory, 'isOpen'), call(factory, 'isTeam', who)])
  return { isOpen, isTeam, canCreate: isOpen || isTeam }
}

export const profile = async (romul, id) => call(factoryOf(romul), 'profile', id)

export const profiles = async (romul) => {
  const list = []
  for (let id = 0; ; id += 1) {
    try {
      list.push({ id, ...(await profile(romul, id)) })
    } catch (error) {
      if (decodeError(error).name === 'BadProfile') return list
      throw error
    }
  }
}

export const symbolTaken = async (romul, symbol) => call(factoryOf(romul), 'symbolTaken', symbol)

export const isAsset = async (romul, asset) => call(factoryOf(romul), 'isAsset', asset)

export const factoryProductCount = async (romul) => call(factoryOf(romul), 'productCount')

export const factoryProductAt = async (romul, index) => call(factoryOf(romul), 'productAt', index)

export const factoryProductOf = async (romul, token) => call(factoryOf(romul), 'productOf', token)

export const factoryProducts = async (romul, offset = 0, limit = 20) => {
  const total = await factoryProductCount(romul)
  const end = Math.min(Number(total), offset + limit)
  const indexes = []
  for (let i = offset; i < end; i += 1) indexes.push(i)
  return { page: await Promise.all(indexes.map((i) => factoryProductAt(romul, i))), total }
}

export const lockOf = async (romul, wallet, token) => {
  const lock = new Contract(wallet, VestingWallet, romul.runner)
  const [owner, start, duration, end, released, releasable] = await Promise.all([
    lock.owner(),
    lock.start(),
    lock.duration(),
    lock.end(),
    token ? lock['released(address)'](token) : lock['released()'](),
    token ? lock['releasable(address)'](token) : lock['releasable()']()
  ])
  return { address: wallet, token: token || null, owner, start, duration, end, released, releasable }
}

export const vestedAmount = (romul, wallet, token, timestamp) => {
  const lock = new Contract(wallet, VestingWallet, romul.runner)
  return token ? lock['vestedAmount(address,uint64)'](token, timestamp) : lock['vestedAmount(uint64)'](timestamp)
}

export const productLocks = async (romul, token) => {
  const record = await factoryProductOf(romul, token)
  const [treasuryLock, tokenLocks, lpLocks] = await Promise.all([
    lockOf(romul, record.treasuryLock, record.token),
    Promise.all(record.tokenLocks.map((wallet) => lockOf(romul, wallet, record.token))),
    Promise.all(record.lpLocks.map((wallet) => lockOf(romul, wallet, record.pair)))
  ])
  return { treasuryLock, tokenLocks, lpLocks }
}
