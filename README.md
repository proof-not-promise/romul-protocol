# Romul Protocol

Romul Protocol is open rails for verifiable products on Arbitrum One.
Products are built from a single template and connect to the root token ROMUL; the base market is a ROMUL/DAI pair on Uniswap V2 code, and the first product is the root staking, with income at a rate fixed when the position is opened.
No address can change the rules or withdraw a budget; the remaining rights are listed with their duration.
Every invariant is checked against the deployed addresses by one script that needs no key.

- Concept: [Machine-Centric Marketing](https://doi.org/10.5281/zenodo.23128107)
- Site: romul-protocol.eth

## Reading order

1. [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): how the contracts are connected.
2. [docs/EMISSION.md](docs/EMISSION.md): allocations, starting pair, root staking constants.
3. [docs/TRUST.md](docs/TRUST.md): rights and trust points.
4. [INVARIANTS.md](INVARIANTS.md): invariants and their checks.
5. [docs/contracts/README.md](docs/contracts/README.md): one reference per contract.
6. [docs/INTEGRATION.md](docs/INTEGRATION.md): reads, writes and sequences for applications and agents.
7. [factory/README.md](factory/README.md): the product factory: rules and references.
8. [kit/README.md](kit/README.md): the frontend kit without pages: reads, writes, hooks, build.
9. [kit/GUIDE.md](kit/GUIDE.md): a page for a product of the product factory on the kit, with an example.

## Build and check

```
cd test
npm install
node build.js
node attest.js --rpc <url> --manifest ../manifest.json
```

`build.js` compiles the contracts; `attest.js` checks a deployment against the build and the manifest.

## Addresses

`manifest.json` holds the addresses of the deployment: the token, the marketing contract, the root staking, the pair
factory and the ROMUL/DAI pair, the vesting contracts, the treasury wallet and the lens. `core()` of the lens returns
the addresses of the router, the vault and `VaultLens`.

Lens on Arbitrum One: `0x53eD46f30BFD272e6D3C04618e1aF43ca3029Bb6`. The attestation script does not check it.
