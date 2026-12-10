const fs = require('fs');
const path = require('path');
const solc = require('solc');

const ROOT = path.resolve(__dirname, '..');
const SOURCES = [path.join(ROOT, 'contracts'), path.join(ROOT, 'factory', 'contracts')];
const OUT = path.join(__dirname, 'build', 'artifacts.json');

const SETTINGS = {
  evmVersion: 'shanghai',
  optimizer: { enabled: true, runs: 200 },
  outputSelection: { '*': { '*': ['abi', 'evm.bytecode.object', 'evm.deployedBytecode.object', 'evm.deployedBytecode.immutableReferences'], '': ['ast'] } },
};

function collect(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return collect(p);
    return e.name.endsWith('.sol') ? [p] : [];
  });
}

function findImport(name) {
  for (const base of [ROOT, path.join(__dirname, 'node_modules')]) {
    const p = path.join(base, name);
    if (fs.existsSync(p)) return { contents: fs.readFileSync(p, 'utf8') };
  }
  return { error: `not found: ${name}` };
}

function declarations(node, names = new Map()) {
  if (Array.isArray(node)) for (const x of node) declarations(x, names);
  else if (node && typeof node === 'object') {
    if (node.nodeType === 'VariableDeclaration') names.set(node.id, node.name);
    for (const x of Object.values(node)) declarations(x, names);
  }
  return names;
}

function references(refs, names, key) {
  const out = {};
  for (const [id, list] of Object.entries(refs || {})) {
    const name = names.get(Number(id));
    if (!name || name in out) throw new Error(`${key}: immutable ${id} has no unique name`);
    out[name] = list;
  }
  return out;
}

const files = SOURCES.flatMap(collect).sort();
const sources = {};
for (const f of files) {
  sources[path.relative(ROOT, f).split(path.sep).join('/')] = { content: fs.readFileSync(f, 'utf8') };
}
sources['@openzeppelin/contracts/finance/VestingWallet.sol'] = { content: findImport('@openzeppelin/contracts/finance/VestingWallet.sol').contents };

fs.rmSync(path.dirname(OUT), { recursive: true, force: true });
fs.mkdirSync(path.dirname(OUT), { recursive: true });

const artifacts = {};
let warnings = 0;
if (files.length > 0) {
  const input = { language: 'Solidity', sources, settings: SETTINGS };
  const output = JSON.parse(solc.compile(JSON.stringify(input), { import: findImport }));
  const messages = output.errors || [];
  const errors = messages.filter((m) => m.severity === 'error');
  warnings = messages.length - errors.length;
  for (const m of messages) console.error(m.formattedMessage);
  if (errors.length > 0) {
    console.error(`build failed: errors ${errors.length}, warnings ${warnings}`);
    process.exit(1);
  }
  const names = declarations(Object.values(output.sources || {}).map((s) => s.ast));
  for (const [source, contracts] of Object.entries(output.contracts || {})) {
    for (const [name, c] of Object.entries(contracts)) {
      const key = `${source}:${name}`;
      artifacts[key] = {
        abi: c.abi,
        bytecode: '0x' + c.evm.bytecode.object,
        deployedBytecode: '0x' + c.evm.deployedBytecode.object,
        immutableReferences: references(c.evm.deployedBytecode.immutableReferences, names, key),
      };
    }
  }
}

fs.writeFileSync(OUT, JSON.stringify(artifacts, null, 1));
console.log(`solc ${solc.version()}: sources ${files.length}, contracts ${Object.keys(artifacts).length}, warnings ${warnings}`);
