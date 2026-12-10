export default [
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "token_",
        "type": "address"
      },
      {
        "internalType": "address",
        "name": "marketing_",
        "type": "address"
      },
      {
        "internalType": "address",
        "name": "staking_",
        "type": "address"
      },
      {
        "internalType": "address",
        "name": "pair_",
        "type": "address"
      },
      {
        "internalType": "address",
        "name": "router_",
        "type": "address"
      },
      {
        "internalType": "address",
        "name": "vault_",
        "type": "address"
      }
    ],
    "stateMutability": "nonpayable",
    "type": "constructor"
  },
  {
    "inputs": [],
    "name": "NotProduct",
    "type": "error"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "product",
        "type": "address"
      },
      {
        "internalType": "address",
        "name": "who",
        "type": "address"
      },
      {
        "internalType": "uint256",
        "name": "offset",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "limit",
        "type": "uint256"
      }
    ],
    "name": "account",
    "outputs": [
      {
        "components": [
          {
            "internalType": "bool",
            "name": "isRegistered",
            "type": "bool"
          },
          {
            "internalType": "address",
            "name": "parent",
            "type": "address"
          },
          {
            "internalType": "bool",
            "name": "isPartner",
            "type": "bool"
          },
          {
            "internalType": "uint256",
            "name": "balance",
            "type": "uint256"
          },
          {
            "internalType": "uint256",
            "name": "staked",
            "type": "uint256"
          },
          {
            "internalType": "uint256",
            "name": "key",
            "type": "uint256"
          },
          {
            "internalType": "uint8",
            "name": "depth",
            "type": "uint8"
          },
          {
            "components": [
              {
                "internalType": "uint256",
                "name": "id",
                "type": "uint256"
              },
              {
                "components": [
                  {
                    "internalType": "address",
                    "name": "account",
                    "type": "address"
                  },
                  {
                    "internalType": "uint64",
                    "name": "start",
                    "type": "uint64"
                  },
                  {
                    "internalType": "uint64",
                    "name": "end",
                    "type": "uint64"
                  },
                  {
                    "internalType": "uint64",
                    "name": "lastClaim",
                    "type": "uint64"
                  },
                  {
                    "internalType": "uint16",
                    "name": "termWeeks",
                    "type": "uint16"
                  },
                  {
                    "internalType": "uint16",
                    "name": "rateBp",
                    "type": "uint16"
                  },
                  {
                    "internalType": "bool",
                    "name": "returned",
                    "type": "bool"
                  },
                  {
                    "internalType": "uint256",
                    "name": "amount",
                    "type": "uint256"
                  },
                  {
                    "internalType": "uint256",
                    "name": "yieldPaid",
                    "type": "uint256"
                  }
                ],
                "internalType": "struct IStaking.Position",
                "name": "position",
                "type": "tuple"
              },
              {
                "internalType": "uint256",
                "name": "pending",
                "type": "uint256"
              }
            ],
            "internalType": "struct Lens.PositionView[]",
            "name": "positions",
            "type": "tuple[]"
          },
          {
            "internalType": "uint256",
            "name": "vaultWeight",
            "type": "uint256"
          },
          {
            "internalType": "uint256",
            "name": "children",
            "type": "uint256"
          },
          {
            "internalType": "uint256",
            "name": "partnerPaid",
            "type": "uint256"
          },
          {
            "internalType": "uint256",
            "name": "partnerClaimable",
            "type": "uint256"
          }
        ],
        "internalType": "struct Lens.Account",
        "name": "a",
        "type": "tuple"
      },
      {
        "internalType": "uint256",
        "name": "totalPositions",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "product",
        "type": "address"
      }
    ],
    "name": "budgetOf",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "budget",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "reserved",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "paid",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "core",
    "outputs": [
      {
        "components": [
          {
            "internalType": "address",
            "name": "token",
            "type": "address"
          },
          {
            "internalType": "address",
            "name": "marketing",
            "type": "address"
          },
          {
            "internalType": "address",
            "name": "staking",
            "type": "address"
          },
          {
            "internalType": "address",
            "name": "pair",
            "type": "address"
          },
          {
            "internalType": "address",
            "name": "router",
            "type": "address"
          },
          {
            "internalType": "address",
            "name": "vault",
            "type": "address"
          },
          {
            "internalType": "address",
            "name": "vaultLens",
            "type": "address"
          },
          {
            "internalType": "uint256",
            "name": "totalSupply",
            "type": "uint256"
          },
          {
            "internalType": "address",
            "name": "marketingCreator",
            "type": "address"
          },
          {
            "internalType": "address",
            "name": "marketingFactory",
            "type": "address"
          },
          {
            "internalType": "bool",
            "name": "marketingSealed",
            "type": "bool"
          },
          {
            "internalType": "uint256",
            "name": "partnerCount",
            "type": "uint256"
          },
          {
            "internalType": "address",
            "name": "keyStaking",
            "type": "address"
          },
          {
            "internalType": "uint256",
            "name": "genesis",
            "type": "uint256"
          },
          {
            "internalType": "uint16",
            "name": "maxRateBp",
            "type": "uint16"
          },
          {
            "internalType": "uint16",
            "name": "minWeeks",
            "type": "uint16"
          },
          {
            "internalType": "uint16",
            "name": "maxWeeks",
            "type": "uint16"
          },
          {
            "internalType": "uint256",
            "name": "minAmount",
            "type": "uint256"
          },
          {
            "components": [
              {
                "internalType": "uint16",
                "name": "maxWeeks",
                "type": "uint16"
              },
              {
                "internalType": "uint16",
                "name": "rateBp",
                "type": "uint16"
              }
            ],
            "internalType": "struct IStaking.RateRow[]",
            "name": "rates",
            "type": "tuple[]"
          },
          {
            "internalType": "uint16[]",
            "name": "multipliers",
            "type": "uint16[]"
          },
          {
            "internalType": "uint16[20]",
            "name": "shareBp",
            "type": "uint16[20]"
          },
          {
            "internalType": "uint256[20]",
            "name": "depthThreshold",
            "type": "uint256[20]"
          },
          {
            "internalType": "address",
            "name": "pairToken0",
            "type": "address"
          },
          {
            "internalType": "address",
            "name": "pairToken1",
            "type": "address"
          },
          {
            "internalType": "address",
            "name": "pairFactory",
            "type": "address"
          },
          {
            "internalType": "address",
            "name": "routerOwner",
            "type": "address"
          },
          {
            "internalType": "address",
            "name": "feeRecipient",
            "type": "address"
          },
          {
            "internalType": "address",
            "name": "adapter",
            "type": "address"
          },
          {
            "internalType": "uint16",
            "name": "defaultFeeBpPartners",
            "type": "uint16"
          },
          {
            "internalType": "uint16",
            "name": "defaultFeeBpOthers",
            "type": "uint16"
          },
          {
            "internalType": "uint256",
            "name": "vaultStart",
            "type": "uint256"
          },
          {
            "internalType": "bool",
            "name": "vaultSealed",
            "type": "bool"
          }
        ],
        "internalType": "struct Lens.Core",
        "name": "c",
        "type": "tuple"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "product",
        "type": "address"
      },
      {
        "internalType": "address",
        "name": "who",
        "type": "address"
      },
      {
        "internalType": "uint8",
        "name": "level",
        "type": "uint8"
      },
      {
        "internalType": "uint256",
        "name": "offset",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "limit",
        "type": "uint256"
      }
    ],
    "name": "downlineAt",
    "outputs": [
      {
        "components": [
          {
            "internalType": "address",
            "name": "account",
            "type": "address"
          },
          {
            "internalType": "uint256",
            "name": "staked",
            "type": "uint256"
          },
          {
            "internalType": "uint256",
            "name": "positions",
            "type": "uint256"
          },
          {
            "internalType": "uint256",
            "name": "children",
            "type": "uint256"
          }
        ],
        "internalType": "struct Lens.Member[]",
        "name": "rows",
        "type": "tuple[]"
      },
      {
        "internalType": "uint256",
        "name": "total",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "product",
        "type": "address"
      },
      {
        "internalType": "address",
        "name": "who",
        "type": "address"
      },
      {
        "internalType": "uint8",
        "name": "maxDepth",
        "type": "uint8"
      }
    ],
    "name": "downlineCounts",
    "outputs": [
      {
        "internalType": "uint256[]",
        "name": "counts",
        "type": "uint256[]"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "product",
        "type": "address"
      },
      {
        "internalType": "address",
        "name": "who",
        "type": "address"
      },
      {
        "internalType": "uint8",
        "name": "level",
        "type": "uint8"
      },
      {
        "internalType": "uint256",
        "name": "offset",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "limit",
        "type": "uint256"
      }
    ],
    "name": "downlineStaked",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "product",
        "type": "address"
      },
      {
        "internalType": "address",
        "name": "who",
        "type": "address"
      }
    ],
    "name": "levels",
    "outputs": [
      {
        "components": [
          {
            "internalType": "uint256",
            "name": "rate",
            "type": "uint256"
          },
          {
            "internalType": "uint256",
            "name": "claimable",
            "type": "uint256"
          },
          {
            "internalType": "bool",
            "name": "open",
            "type": "bool"
          },
          {
            "internalType": "uint256",
            "name": "opensAt",
            "type": "uint256"
          },
          {
            "internalType": "uint256",
            "name": "expected",
            "type": "uint256"
          },
          {
            "internalType": "uint256",
            "name": "settledAt",
            "type": "uint256"
          }
        ],
        "internalType": "struct IMarketing.LevelView[20]",
        "name": "",
        "type": "tuple[20]"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "market",
    "outputs": [
      {
        "components": [
          {
            "internalType": "address",
            "name": "otherToken",
            "type": "address"
          },
          {
            "internalType": "uint256",
            "name": "reserveToken",
            "type": "uint256"
          },
          {
            "internalType": "uint256",
            "name": "reserveOther",
            "type": "uint256"
          },
          {
            "internalType": "uint32",
            "name": "blockTimestampLast",
            "type": "uint32"
          },
          {
            "internalType": "uint256",
            "name": "price",
            "type": "uint256"
          },
          {
            "internalType": "uint256",
            "name": "price0CumulativeLast",
            "type": "uint256"
          },
          {
            "internalType": "uint256",
            "name": "price1CumulativeLast",
            "type": "uint256"
          },
          {
            "internalType": "uint256",
            "name": "lpTotalSupply",
            "type": "uint256"
          }
        ],
        "internalType": "struct Lens.Market",
        "name": "m",
        "type": "tuple"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "marketingContract",
    "outputs": [
      {
        "internalType": "address",
        "name": "",
        "type": "address"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "product",
        "type": "address"
      },
      {
        "internalType": "address",
        "name": "who",
        "type": "address"
      },
      {
        "internalType": "uint8",
        "name": "level",
        "type": "uint8"
      }
    ],
    "name": "marks",
    "outputs": [
      {
        "internalType": "uint256[]",
        "name": "markHours",
        "type": "uint256[]"
      },
      {
        "internalType": "uint256[]",
        "name": "drops",
        "type": "uint256[]"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "pair",
    "outputs": [
      {
        "internalType": "address",
        "name": "",
        "type": "address"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "offset",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "limit",
        "type": "uint256"
      }
    ],
    "name": "products",
    "outputs": [
      {
        "internalType": "address[]",
        "name": "page",
        "type": "address[]"
      },
      {
        "internalType": "uint256",
        "name": "total",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "tokenIn",
        "type": "address"
      },
      {
        "internalType": "address",
        "name": "tokenOut",
        "type": "address"
      },
      {
        "internalType": "uint256",
        "name": "amountIn",
        "type": "uint256"
      },
      {
        "internalType": "address",
        "name": "who",
        "type": "address"
      }
    ],
    "name": "quote",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "amountOut",
        "type": "uint256"
      },
      {
        "internalType": "uint16",
        "name": "feeBp",
        "type": "uint16"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "router",
    "outputs": [
      {
        "internalType": "address",
        "name": "",
        "type": "address"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "staking",
    "outputs": [
      {
        "internalType": "address",
        "name": "",
        "type": "address"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "product",
        "type": "address"
      }
    ],
    "name": "stakingStats",
    "outputs": [
      {
        "components": [
          {
            "internalType": "uint256",
            "name": "staked",
            "type": "uint256"
          },
          {
            "internalType": "uint256",
            "name": "rewardBudget",
            "type": "uint256"
          },
          {
            "internalType": "uint256",
            "name": "obligations",
            "type": "uint256"
          },
          {
            "internalType": "uint256",
            "name": "positionCount",
            "type": "uint256"
          }
        ],
        "internalType": "struct Lens.StakingStats",
        "name": "s",
        "type": "tuple"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "system",
    "outputs": [
      {
        "components": [
          {
            "internalType": "uint256",
            "name": "registered",
            "type": "uint256"
          },
          {
            "internalType": "uint256",
            "name": "partners",
            "type": "uint256"
          },
          {
            "internalType": "uint256",
            "name": "staked",
            "type": "uint256"
          },
          {
            "internalType": "uint256",
            "name": "rewardBudget",
            "type": "uint256"
          },
          {
            "internalType": "uint256",
            "name": "obligations",
            "type": "uint256"
          },
          {
            "internalType": "uint256",
            "name": "positionCount",
            "type": "uint256"
          }
        ],
        "internalType": "struct Lens.System",
        "name": "s",
        "type": "tuple"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "token",
    "outputs": [
      {
        "internalType": "address",
        "name": "",
        "type": "address"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "vault",
    "outputs": [
      {
        "internalType": "address",
        "name": "",
        "type": "address"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "vaultLens",
    "outputs": [
      {
        "internalType": "contract VaultLens",
        "name": "",
        "type": "address"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  }
]
