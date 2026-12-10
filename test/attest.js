const fs = require('fs');
const path = require('path');
const { ethers } = require('ethers');

const ARTIFACTS = path.join(__dirname, 'build', 'artifacts.json');
const KEYS = {
  RomulToken: 'contracts/core/RomulToken.sol:RomulToken',
  Marketing: 'contracts/core/Marketing.sol:Marketing',
  Staking: 'contracts/core/Staking.sol:Staking',
  StakingDeployer: 'contracts/core/StakingDeployer.sol:StakingDeployer',
  VestingWallet: '@openzeppelin/contracts/finance/VestingWallet.sol:VestingWallet',
  Multisig: 'contracts/wallet/Multisig.sol:Multisig',
  UniswapV2Factory: 'contracts/amm/UniswapV2Factory.sol:UniswapV2Factory',
  UniswapV2Pair: 'contracts/amm/UniswapV2Pair.sol:UniswapV2Pair',
};
const ZERO = ethers.ZeroAddress;
const ARBITRUM_ONE = 42161n;
const ARBITRUM_DAI = '0xDA10009cBd5D07dd0CeCc66161FC93D7c9000da1';
const TOKEN_NAME = 'Romul';
const TOKEN_VERSION = '1';
const PAGE = 100n;
const SECTIONS = ['rootRewards', 'ecosystemReserve', 'lpStakingProgram', 'liquidityVesting', 'distributionVesting', 'team', 'directMarketing'];
const VESTED = SECTIONS.filter((x) => x !== 'rootRewards');
const IMMUTABLES = {
  RomulToken: {},
  Marketing: getters('creator', 'treasury', 'templateCodeHash', 'stakingDeployer'),
  Staking: {},
  StakingDeployer: {},
  VestingWallet: { _start: 'start', _duration: 'duration' },
  Multisig: getters('threshold'),
  UniswapV2Factory: {},
  UniswapV2Pair: {},
};

function getters(...names) {
  return Object.fromEntries(names.map((x) => [x, x]));
}

function args(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i += 2) {
    if (argv[i] === '--rpc') out.rpc = argv[i + 1];
    else if (argv[i] === '--manifest') out.manifest = argv[i + 1];
    else return null;
  }
  return out.rpc && out.manifest ? out : null;
}

class Fail extends Error {}

function expect(condition, detail) {
  if (!condition) throw new Fail(detail);
  return detail;
}

function sqrt(n) {
  if (n < 2n) return n;
  let x = n;
  let y = (x + 1n) / 2n;
  while (y < x) {
    x = y;
    y = (x + n / x) / 2n;
  }
  return x;
}

function same(a, b) {
  return ethers.getAddress(a) === ethers.getAddress(b);
}

function word(v) {
  return typeof v === 'string' ? ethers.zeroPadValue(v, 32).toLowerCase() : ethers.toBeHex(v, 32);
}

function shortString(text) {
  const bytes = ethers.toUtf8Bytes(text);
  const out = new Uint8Array(32);
  out.set(bytes);
  out[31] = bytes.length;
  return ethers.hexlify(out);
}

function json(x) {
  return JSON.stringify(x, (_, v) => (typeof v === 'bigint' ? v.toString() : v));
}

function plain(x) {
  if (x instanceof ethers.Result || Array.isArray(x)) return [...x].map(plain);
  return typeof x === 'string' && ethers.isAddress(x) ? ethers.getAddress(x) : x;
}

function eq(a, b) {
  return json(plain(a)) === json(plain(b));
}

async function main() {
  const opts = args(process.argv.slice(2));
  if (!opts) throw new Error('usage: node attest.js --rpc <url> --manifest <file>');
  if (!fs.existsSync(ARTIFACTS)) throw new Error('no build artifacts: run node build.js in test/ first');
  const artifacts = JSON.parse(fs.readFileSync(ARTIFACTS, 'utf8'));
  const m = JSON.parse(fs.readFileSync(opts.manifest, 'utf8'));
  const provider = new ethers.JsonRpcProvider(opts.rpc, undefined, { staticNetwork: ethers.Network.from(BigInt(m.chainId)) });
  const chainId = BigInt(await provider.send('eth_chainId', []));
  const block = await provider.getBlock('latest');
  const tag = block.number;
  const now = BigInt(block.timestamp);
  console.log(`network chainId ${chainId}, block ${tag}, time ${now}`);
  if (chainId !== BigInt(m.chainId)) {
    provider.destroy();
    throw new Error(`chain id ${chainId} differs from the manifest ${m.chainId}`);
  }

  const abi = (name) => artifacts[KEYS[name]].abi;
  const at = (name, address) => new ethers.Contract(address, abi(name), provider);
  const call = (c, sig, ...a) => c.getFunction(sig)(...a, { blockTag: tag });
  const pages = async (c, sig, ...a) => {
    const out = [];
    for (let offset = 0n; ; offset += PAGE) {
      const [page, total] = await call(c, sig, ...a, offset, PAGE);
      out.push(...page);
      if (offset + PAGE >= total) {
        expect(BigInt(out.length) === total, `${sig}: pages hold ${out.length} entries, total ${total}`);
        return out.map((x) => (typeof x === 'string' ? ethers.getAddress(x) : x));
      }
    }
  };
  const erc20 = (address) => new ethers.Contract(address, ['function balanceOf(address) view returns (uint256)'], provider);
  const balance = (token, who) => call(erc20(token), 'balanceOf', who);

  const counts = { PASS: 0, FAIL: 0 };
  async function check(id, scope, fn) {
    let status = 'PASS';
    let detail;
    try {
      detail = await fn();
    } catch (e) {
      status = 'FAIL';
      detail = e instanceof Fail ? e.message : `read failed: ${e.shortMessage || e.message}`;
    }
    counts[status] += 1;
    console.log(`${id} ${status}${scope ? ` [${scope}]` : ''} ${detail}`);
  }
  async function code(name, address, extra = {}) {
    const artifact = artifacts[KEYS[name]];
    const onchain = ethers.getBytes(await provider.getCode(address, tag));
    const build = ethers.getBytes(artifact.deployedBytecode);
    expect(onchain.length > 0, `no code at ${address}`);
    expect(onchain.length === build.length, `code length ${onchain.length}, build ${build.length}`);
    expect(artifact.immutableReferences, `no immutableReferences of ${name} in the build artifacts: run node build.js`);
    const windows = Object.entries(artifact.immutableReferences).flatMap(([immutable, list]) => list.map((r) => ({ immutable, start: r.start, length: r.length })));
    const inWindow = new Set(windows.flatMap((w) => Array.from({ length: w.length }, (_, k) => w.start + k)));
    for (let i = 0; i < build.length; ++i) {
      expect(onchain[i] === build[i] || inWindow.has(i), `code differs from build ${name} at byte ${i}`);
    }
    const c = at(name, address);
    const values = Object.fromEntries(Object.entries(extra).map(([k, x]) => [k, x.toLowerCase()]));
    for (const [immutable, getter] of Object.entries(IMMUTABLES[name])) values[immutable] = word(await call(c, getter));
    for (const w of windows) {
      expect(w.immutable in values, `immutable ${w.immutable} of ${name}: no expected value`);
      const held = ethers.hexlify(onchain.slice(w.start, w.start + w.length));
      expect(held === values[w.immutable], `immutable window at byte ${w.start} holds ${held}, not the value of ${w.immutable} ${values[w.immutable]}`);
    }
    return `code equals build ${name}, ${build.length} bytes; immutable windows ${windows.length}, each equals its immutable`;
  }

  const marketing = at('Marketing', m.marketing.address);
  const staking = at('Staking', m.rootStaking.address);
  const factory = at('UniswapV2Factory', m.pairFactory.address);
  const pair = at('UniswapV2Pair', m.pair.address);
  const orZero = (a) => (a === null ? ZERO : a);
  const once = (fn) => {
    let p;
    return () => (p ||= fn());
  };
  const productList = once(() => pages(marketing, 'products'));

  const domain = { name: TOKEN_NAME, version: TOKEN_VERSION, chainId, verifyingContract: m.token.address };
  await check('T-1', '', async () => `${await code('RomulToken', m.token.address, {
    _cachedDomainSeparator: ethers.TypedDataEncoder.hashDomain(domain), _cachedChainId: word(chainId), _cachedThis: word(m.token.address),
    _hashedName: ethers.id(TOKEN_NAME), _hashedVersion: ethers.id(TOKEN_VERSION), _name: shortString(TOKEN_NAME), _version: shortString(TOKEN_VERSION),
  })}`);
  await check('T-2', '', async () => {
    expect(m.sections, 'no sections in the manifest');
    const sections = SECTIONS.filter((x) => !(x in m.sections));
    expect(sections.length === 0, `sections missing from the manifest: ${sections.join(', ')}`);
    const vestings = m.vestings || [];
    const names = vestings.map((w) => w.name);
    expect(new Set(names).size === names.length, `vesting names repeat in the manifest: ${names.join(', ')}`);
    const other = (w) => w.token !== undefined && w.section === undefined && ethers.isAddress(w.token) && !same(w.token, m.token.address);
    const unknown = vestings.filter((w) => (w.token === undefined ? !VESTED.includes(w.section) : !other(w))).map((w) => w.name);
    expect(unknown.length === 0, `vestings with neither a section of the supply nor a token other than ROMUL in the manifest: ${unknown.join(', ')}`);
    const empty = VESTED.filter((x) => !vestings.some((w) => w.section === x));
    expect(empty.length === 0, `sections without a vesting in the manifest: ${empty.join(', ')}`);
    const others = vestings.filter(other).length;
    return `the ${SECTIONS.length} sections and ${vestings.length} vestings are in the manifest, ${others} of them of other tokens; every vested section has a vesting`;
  });
  for (const [section, amount] of Object.entries(m.sections || {})) {
    await check('T-2', section, async () => {
      if (section === 'rootRewards') {
        return `section ${amount}: put into the reward budget of the root staking at deployment and spent by payouts, not held; rewardBudget ${await call(staking, 'rewardBudget')}; S-3 checks that it covers the promised income`;
      }
      const list = (m.vestings || []).filter((x) => x.section === section);
      expect(list.length > 0, `no vesting for the section ${section} in the manifest`);
      let held = 0n;
      for (const w of list) held += (await balance(m.token.address, w.address)) + (await call(at('VestingWallet', w.address), 'released(address)', m.token.address));
      const what = `balance + released of the vestings ${list.map((w) => w.name).join(', ')}`;
      return expect(held >= BigInt(amount), `${what} ${held}, section ${amount}`);
    });
  }

  await check('M-1', '', async () => {
    const line = await code('Marketing', m.marketing.address);
    const d = m.stakingDeployer;
    expect(d && d.address, 'no stakingDeployer address in the manifest');
    const bound = await call(marketing, 'stakingDeployer');
    expect(same(bound, d.address), `stakingDeployer ${bound}, manifest ${d.address}`);
    const deployer = await code('StakingDeployer', d.address);
    const back = await call(at('StakingDeployer', d.address), 'marketing');
    expect(same(back, m.marketing.address), `marketing of the staking deployer ${back}, marketing contract ${m.marketing.address}`);
    return `${line}; stakingDeployer ${bound} equals the manifest: ${deployer}, bound to the marketing contract`;
  });
  await check('M-2', '', async () => {
    const creator = await call(marketing, 'creator');
    const treasury = await call(marketing, 'treasury');
    expect(same(creator, m.creator), `creator ${creator}, manifest ${m.creator}`);
    return expect(same(treasury, m.marketing.treasury), `treasury ${treasury}, manifest ${m.marketing.treasury}`);
  });
  await check('M-3', '', async () => {
    const sealed = await call(marketing, 'isSealed');
    return expect(sealed === true, `isSealed ${sealed}`);
  });
  await check('M-4', '', async () => {
    const f = await call(marketing, 'factory');
    return expect(same(f, orZero(m.marketing.factory)), `factory ${f}, manifest ${m.marketing.factory}`);
  });
  await check('M-5', '', async () => {
    const owed = new Map();
    for (const p of await productList()) {
      const reward = ethers.getAddress(await call(at('Staking', p), 'rewardToken'));
      const [budget, , paid] = await call(marketing, 'budgetOf', p);
      owed.set(reward, (owed.get(reward) || 0n) + budget - paid);
    }
    const rows = [];
    for (const [t, need] of owed) {
      const held = await balance(t, m.marketing.address);
      expect(held >= need, `balance of ${t} ${held} below sum of budget - paid ${need}`);
      rows.push(`${t}: balance ${held} >= ${need}`);
    }
    return rows.join('; ') || 'no products';
  });
  await check('M-6', '', async () => {
    const build = ethers.keccak256(artifacts[KEYS.Staking].deployedBytecode);
    const hash = await call(marketing, 'templateCodeHash');
    expect(hash === build, `templateCodeHash ${hash}, build Staking runtime ${build}`);
    return `templateCodeHash equals the build Staking runtime hash`;
  });

  const s = m.rootStaking;
  await check('S-1', '', () => code('Staking', s.address));
  await check('S-2', '', async () => {
    const got = {
      stakeToken: await call(staking, 'stakeToken'),
      rewardToken: await call(staking, 'rewardToken'),
      marketing: await call(staking, 'marketing'),
      genesis: (await call(staking, 'genesis')).toString(),
      maxRateBp: Number(await call(staking, 'maxRateBp')),
      minWeeks: Number(await call(staking, 'minWeeks')),
      maxWeeks: Number(await call(staking, 'maxWeeks')),
      minAmount: (await call(staking, 'minAmount')).toString(),
      rates: (await call(staking, 'rateTable')).map((r) => ({ maxWeeks: Number(r[0]), rateBp: Number(r[1]) })),
      multiplierBp: (await call(staking, 'multipliers')).map(Number),
    };
    const want = Object.fromEntries(Object.keys(got).map((k) => [k, s[k]]));
    for (const k of Object.keys(got)) expect(eq(got[k], want[k]), `${k} ${json(got[k])}, manifest ${json(want[k])}`);
    for (const k of ['stakeToken', 'rewardToken']) expect(same(got[k], m.token.address), `${k} ${got[k]}, ROMUL ${m.token.address}`);
    expect(same(got.marketing, m.marketing.address), `marketing ${got.marketing}, marketing contract ${m.marketing.address}`);
    return `stakeToken and rewardToken ROMUL, marketing the marketing contract, genesis ${got.genesis}, maxRateBp ${got.maxRateBp}, weeks ${got.minWeeks}-${got.maxWeeks}, minAmount ${got.minAmount}, rates ${got.rates.length}, multipliers ${got.multiplierBp.length} equal the manifest`;
  });
  await check('S-3', '', async () => {
    const total = await call(staking, 'totalStaked');
    const budget = await call(staking, 'rewardBudget');
    const stake = await call(staking, 'stakeToken');
    const reward = await call(staking, 'rewardToken');
    const owed = await call(staking, 'obligations');
    expect(owed <= budget, `obligations ${owed} above rewardBudget ${budget}`);
    if (same(stake, reward)) {
      const held = await balance(stake, s.address);
      expect(held >= total + budget, `balance ${held} below totalStaked ${total} + rewardBudget ${budget}`);
      return `balance ${held} >= totalStaked ${total} + rewardBudget ${budget}; obligations ${owed} <= rewardBudget`;
    }
    const heldStake = await balance(stake, s.address);
    const heldReward = await balance(reward, s.address);
    expect(heldStake >= total, `stake token balance ${heldStake} below totalStaked ${total}`);
    expect(heldReward >= budget, `reward token balance ${heldReward} below rewardBudget ${budget}`);
    return `stake balance ${heldStake} >= ${total}, reward balance ${heldReward} >= ${budget}; obligations ${owed} <= rewardBudget`;
  });

  for (const w of m.vestings) {
    const c = at('VestingWallet', w.address);
    await check('W-1', w.name, () => code('VestingWallet', w.address));
    await check('W-2', w.name, async () => {
      const start = await call(c, 'start');
      const duration = await call(c, 'duration');
      return expect(start === BigInt(w.start) && duration === BigInt(w.duration), `start ${start}, duration ${duration}; manifest ${w.start}, ${w.duration}`);
    });
  }

  const g = m.multisig;
  await check('G-1', '', () => code('Multisig', g.address));

  await check('A-1', '', () => code('UniswapV2Factory', m.pairFactory.address));
  await check('A-2', '', () => code('UniswapV2Pair', m.pair.address));
  await check('A-3', '', async () => {
    const p = await call(factory, 'getPair', m.token.address, m.dai);
    const [t0, t1] = BigInt(m.token.address) < BigInt(m.dai) ? [m.token.address, m.dai] : [m.dai, m.token.address];
    const got = [p, await call(pair, 'factory'), await call(pair, 'token0'), await call(pair, 'token1')];
    const line = `getPair(ROMUL, DAI), pair factory, token0, token1 ${json(plain(got))}`;
    expect(eq(got, [m.pair.address, m.pairFactory.address, t0, t1]), line);
    if (chainId !== ARBITRUM_ONE) return `${line}; chainId ${chainId}: the DAI address of Arbitrum One not checked`;
    expect(same(m.dai, ARBITRUM_DAI), `dai ${m.dai}, DAI on Arbitrum One ${ARBITRUM_DAI}`);
    return `${line}; dai is DAI on Arbitrum One`;
  });
  await check('A-4', '', async () => {
    const setter = await call(factory, 'feeToSetter');
    return expect(setter === ZERO, `feeToSetter ${setter}`);
  });
  await check('A-5', '', async () => {
    const feeTo = await call(factory, 'feeTo');
    return expect(same(feeTo, m.pairFactory.feeTo), `feeTo ${feeTo}, manifest ${m.pairFactory.feeTo}`);
  });
  const lockedLp = (m.vestings || []).filter((w) => w.token !== undefined);
  for (const w of lockedLp) {
    await check('A-6', w.name, async () => {
      expect(w.amount !== undefined, `no amount for the vesting ${w.name} in the manifest`);
      const held = (await balance(w.token, w.address)) + (await call(at('VestingWallet', w.address), 'released(address)', w.token));
      return expect(held >= BigInt(w.amount), `balance + released of ${w.token} in the vesting ${held}, manifest ${w.amount}`);
    });
  }
  for (const b of m.burnedLp || []) {
    await check('A-6', b.name, async () => {
      const p = await call(factory, 'getPair', m.token.address, b.token);
      expect(same(p, b.pair), `getPair(ROMUL, ${b.token}) ${p}, manifest ${b.pair}`);
      const burned = await balance(b.pair, ZERO);
      const minted = sqrt(BigInt(b.tokenAmount) * BigInt(b.romulAmount));
      return expect(burned >= minted, `LP of ${b.pair} at the zero address ${burned}, minted at creation for ${b.tokenAmount} and ${b.romulAmount} ROMUL ${minted}`);
    });
  }
  if (lockedLp.length === 0 && !(m.burnedLp || []).length) await check('A-6', '', async () => 'no locked or burned LP in the manifest');
  console.log(`checked ${counts.PASS + counts.FAIL}: PASS ${counts.PASS}, FAIL ${counts.FAIL}`);
  provider.destroy();
  process.exitCode = counts.FAIL === 0 ? 0 : 1;
}

main().catch((e) => {
  console.log(`error: ${e.shortMessage || e.message}`);
  process.exitCode = 2;
});
