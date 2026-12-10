import { useState } from 'react'
import { formatUnits, parseUnits } from 'ethers'
import {
  useNetwork,
  useRomul,
  useWatch,
  useChainNow,
  useProductOf,
  useTermRates,
  useTokenMeta,
  useProductBalances,
  useAccountView,
  usePositions,
  useStakingWrite,
  usePartner,
  useMarketingWrite
} from '@kit/hooks'
import { decodeError, resolveParent } from '@kit/core'
import { PRODUCT } from './product'

const show = (value, decimals) => Number(formatUnits(value ?? 0n, decimals)).toLocaleString('en-US', { maximumFractionDigits: 4 })
const day = (seconds) => new Date(Number(seconds) * 1000).toISOString().slice(0, 10)
const parentInLink = new URLSearchParams(window.location.search).get('parent')
const hasProgram = (view) => view.shareBp.some((bp) => Number(bp) > 0)
const busy = (write) => write.status === 'signing' || write.status === 'pending'

function Status({ write }) {
  if (write.status === 'idle') return null
  if (write.status === 'failed') return <p className="note error">Refused: {write.error?.revert?.name}</p>
  return <p className="note">Transaction: {write.status}</p>
}

function Terms({ view }) {
  const { data: reward } = useTokenMeta(view.rewardToken)
  const unit = Number(view.decimals)
  const levels = view.shareBp.filter((bp) => Number(bp) > 0).length
  return (
    <section>
      <h2>Terms</h2>
      <dl>
        <dt>Product</dt>
        <dd>
          {view.name} ({view.symbol})
        </dd>
        <dt>Staking</dt>
        <dd>
          <code>{view.staking}</code>
        </dd>
        <dt>Least amount</dt>
        <dd>
          {show(view.minAmount, unit)} {view.symbol}
        </dd>
        <dt>Term</dt>
        <dd>
          {Number(view.minWeeks)} to {Number(view.maxWeeks)} weeks
        </dd>
        <dt>Rate table</dt>
        <dd>
          {view.rates.map((row) => `up to ${Number(row.maxWeeks)} weeks: ${Number(row.rateBp)} bp a week`).join('; ')}
        </dd>
        <dt>This week</dt>
        <dd>
          week {Number(view.week)}, curve {Number(view.multiplierBp) / 100}%
        </dd>
        <dt>Staked</dt>
        <dd>
          {show(view.staked, unit)} {view.symbol}
        </dd>
        <dt>Reward budget</dt>
        <dd>
          {show(view.rewardBudget, reward?.decimals ?? 18)} {reward?.symbol}
        </dd>
        <dt>Owed to positions</dt>
        <dd>
          {show(view.obligations, reward?.decimals ?? 18)} {reward?.symbol}
        </dd>
        <dt>Partner program</dt>
        <dd>{hasProgram(view) ? `${levels} levels, budget ${show(view.budget, reward?.decimals ?? 18)} ${reward?.symbol ?? ''}` : 'none'}</dd>
      </dl>
    </section>
  )
}

function Open({ view }) {
  const { address } = useNetwork()
  const { data: romul } = useRomul()
  const { data: now } = useChainNow()
  const { data: balances } = useProductBalances(PRODUCT)
  const { data: account } = useAccountView(0, 1, PRODUCT)
  const { data: rates } = useTermRates(PRODUCT)
  const staking = useStakingWrite(PRODUCT)
  const [amount, setAmount] = useState('')
  const [weeks, setWeeks] = useState(String(Number(view.minWeeks)))
  const unit = Number(view.decimals)
  const term = Number(weeks)
  const rate = rates?.terms.find((row) => row.weeks === term)
  let value = null
  try {
    value = amount ? parseUnits(amount, unit) : null
  } catch {
    value = null
  }
  const ready = staking.ready && romul && now && account && rate && value !== null && value >= view.minAmount && !busy(staking)

  const submit = async (event) => {
    event.preventDefault()
    const parent = await resolveParent(romul, address, account.isRegistered, parentInLink)
    const receipt = await staking.openWithPermit(address, value, term, parent, BigInt(now + 3600)).catch(() => null)
    if (receipt) setAmount('')
  }

  return (
    <section>
      <h2>Open a position</h2>
      <form onSubmit={submit}>
        <label>
          Amount, {view.symbol}
          <input name="amount" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder={show(view.minAmount, unit)} />
        </label>
        <label>
          Term, weeks
          <input name="weeks" type="number" min={Number(view.minWeeks)} max={Number(view.maxWeeks)} value={weeks} onChange={(event) => setWeeks(event.target.value)} />
        </label>
        <button type="submit" disabled={!ready}>
          Open
        </button>
      </form>
      <p className="note">
        Balance {show(balances?.tokenBalance, unit)} {view.symbol}. Rate for this term: {rate ? `${rate.rateBp} bp a week` : 'outside the terms'}.
      </p>
      <Status write={staking} />
    </section>
  )
}

function Positions({ view }) {
  const { data } = usePositions(PRODUCT, 0, 20)
  const { data: now } = useChainNow()
  const { data: reward } = useTokenMeta(view.rewardToken)
  const staking = useStakingWrite(PRODUCT)
  const unit = Number(view.decimals)
  const rows = data?.rows ?? []
  return (
    <section>
      <h2>Your positions</h2>
      {rows.length === 0 ? (
        <p className="note">No positions yet.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Id</th>
              <th>Amount</th>
              <th>Term</th>
              <th>Rate</th>
              <th>Ends</th>
              <th>To claim</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const end = Number(row.end)
              const due = row.claimable > 0n || (!row.returned && now >= end)
              return (
                <tr key={String(row.id)}>
                  <td>{String(row.id)}</td>
                  <td>
                    {show(row.amount, unit)} {view.symbol}
                  </td>
                  <td>{Number(row.termWeeks)} weeks</td>
                  <td>{Number(row.rateBp)} bp a week</td>
                  <td>{day(end)}</td>
                  <td>
                    {show(row.claimable, reward?.decimals ?? 18)} {reward?.symbol}
                  </td>
                  <td>
                    <button type="button" disabled={!due || busy(staking)} onClick={() => staking.claim(row.id).catch(() => null)}>
                      Claim
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}
      {data && data.total > BigInt(rows.length) ? <p className="note">First {rows.length} of {String(data.total)}.</p> : null}
      <Status write={staking} />
    </section>
  )
}

function Partner({ view, account }) {
  const { address } = useNetwork()
  const { levels, claimableOf } = usePartner(PRODUCT)
  const { data: reward } = useTokenMeta(view.rewardToken)
  const marketing = useMarketingWrite(PRODUCT)
  const decimals = reward?.decimals ?? 18
  const link = `${window.location.origin}${window.location.pathname}?parent=${address}`
  const rows = (levels.data ?? []).map((row, i) => ({ ...row, level: i + 1, shareBp: Number(view.shareBp[i]) })).filter((row) => row.shareBp > 0)
  return (
    <section>
      <h2>Partner program</h2>
      <dl>
        <dt>Open levels</dt>
        <dd>
          {Number(account.depth)} of {rows.length}
        </dd>
        <dt>To claim</dt>
        <dd>
          {show(claimableOf.data, decimals)} {reward?.symbol}
        </dd>
        <dt>Paid</dt>
        <dd>
          {show(account.partnerPaid, decimals)} {reward?.symbol}
        </dd>
        <dt>Your link</dt>
        <dd>
          <code>{link}</code>
        </dd>
      </dl>
      <table>
        <thead>
          <tr>
            <th>Level</th>
            <th>Share</th>
            <th>Open</th>
            <th>Rate a week</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.level}>
              <td>{row.level}</td>
              <td>{row.shareBp / 100}%</td>
              <td>{row.open ? 'yes' : `at ${show(row.opensAt, 18)} of the key stake`}</td>
              <td>
                {show(row.rate, decimals)} {reward?.symbol}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        <button type="button" disabled={!marketing.ready || !(claimableOf.data > 0n) || busy(marketing)} onClick={() => marketing.claim().catch(() => null)}>
          Claim partner income
        </button>
      </p>
      <Status write={marketing} />
    </section>
  )
}

function PartnerGate({ view }) {
  const { data: account } = useAccountView(0, 1, PRODUCT)
  if (!hasProgram(view) || !account?.isPartner) return null
  return <Partner view={view} account={account} />
}

function Product() {
  const { isConnected } = useNetwork()
  const view = useProductOf(PRODUCT)
  if (view.error) return <p className="error">The product did not answer: {decodeError(view.error).name}</p>
  if (!view.data) return <p className="note">Reading the product.</p>
  return (
    <>
      <Terms view={view.data} />
      {isConnected ? (
        <>
          <Open view={view.data} />
          <Positions view={view.data} />
          <PartnerGate view={view.data} />
        </>
      ) : (
        <section>
          <p className="note">Connect a wallet to open a position.</p>
        </section>
      )}
    </>
  )
}

export default function App() {
  const { chainId, supported, lens, productLens } = useNetwork()
  useWatch(PRODUCT ? [PRODUCT] : [])
  let body = <Product />
  if (!PRODUCT) body = <p className="error">Set VITE_PRODUCT_STAKING to the staking address of the product.</p>
  else if (!supported) body = <p className="error">Switch the wallet to a network of the kit.</p>
  else if (!lens || !productLens) body = <p className="error">Set VITE_LENS_{chainId} and VITE_PRODUCT_LENS_{chainId}.</p>
  return (
    <main>
      <header>
        <h1>Product</h1>
        <appkit-button />
      </header>
      {body}
    </main>
  )
}
