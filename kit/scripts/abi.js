import { existsSync, readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const NAMES = ['RomulToken', 'Marketing', 'Staking', 'Vault', 'Router', 'Lens', 'VaultLens', 'ProductLens', 'ProductFactory', 'Multisig', 'VestingWallet', 'UniswapV2Pair', 'UniswapV3Adapter']

const source = fileURLToPath(new URL('../../test/build/artifacts.json', import.meta.url))
const target = fileURLToPath(new URL('../src/abi/', import.meta.url))

if (!existsSync(source)) throw new Error(`${source} not found: npm run abi needs the build of test/ in the full repository`)

const artifacts = JSON.parse(readFileSync(source, 'utf8'))

rmSync(target, { recursive: true, force: true })
mkdirSync(target, { recursive: true })

for (const name of NAMES) {
  const keys = Object.keys(artifacts).filter((key) => key.endsWith(`:${name}`))
  if (keys.length !== 1) throw new Error(`${name}: ${keys.length} artifacts`)
  const abi = artifacts[keys[0]].abi
  writeFileSync(`${target}${name}.js`, `export default ${JSON.stringify(abi, null, 2)}\n`)
  console.log(`${name} ${abi.length}`)
}

writeFileSync(`${target}index.js`, NAMES.map((name) => `export { default as ${name} } from './${name}.js'`).join('\n') + '\n')
