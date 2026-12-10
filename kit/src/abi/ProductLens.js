export default [
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "marketing_",
        "type": "address"
      },
      {
        "internalType": "address",
        "name": "router_",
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
    "inputs": [],
    "name": "MAX_PAGE",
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
      }
    ],
    "name": "productBalances",
    "outputs": [
      {
        "components": [
          {
            "internalType": "uint256",
            "name": "tokenBalance",
            "type": "uint256"
          },
          {
            "internalType": "uint256",
            "name": "lpBalance",
            "type": "uint256"
          },
          {
            "internalType": "uint256",
            "name": "tokenAllowanceStaking",
            "type": "uint256"
          },
          {
            "internalType": "uint256",
            "name": "tokenAllowanceRouter",
            "type": "uint256"
          },
          {
            "internalType": "uint256",
            "name": "lpAllowanceRouter",
            "type": "uint256"
          }
        ],
        "internalType": "struct ProductLens.ProductBalances",
        "name": "b",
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
      }
    ],
    "name": "productMarket",
    "outputs": [
      {
        "components": [
          {
            "internalType": "address",
            "name": "pair",
            "type": "address"
          },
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
            "internalType": "uint256",
            "name": "priceOther",
            "type": "uint256"
          },
          {
            "internalType": "uint256",
            "name": "priceDai",
            "type": "uint256"
          },
          {
            "internalType": "uint256",
            "name": "lpTotalSupply",
            "type": "uint256"
          },
          {
            "internalType": "uint32",
            "name": "blockTimestampLast",
            "type": "uint32"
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
          }
        ],
        "internalType": "struct ProductLens.ProductMarket",
        "name": "m",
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
      }
    ],
    "name": "productOf",
    "outputs": [
      {
        "components": [
          {
            "internalType": "address",
            "name": "staking",
            "type": "address"
          },
          {
            "internalType": "address",
            "name": "stakeToken",
            "type": "address"
          },
          {
            "internalType": "address",
            "name": "rewardToken",
            "type": "address"
          },
          {
            "internalType": "string",
            "name": "name",
            "type": "string"
          },
          {
            "internalType": "string",
            "name": "symbol",
            "type": "string"
          },
          {
            "internalType": "uint8",
            "name": "decimals",
            "type": "uint8"
          },
          {
            "internalType": "uint256",
            "name": "totalSupply",
            "type": "uint256"
          },
          {
            "internalType": "address",
            "name": "pair",
            "type": "address"
          },
          {
            "internalType": "bool",
            "name": "confirmed",
            "type": "bool"
          },
          {
            "internalType": "address",
            "name": "keyStaking",
            "type": "address"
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
            "internalType": "uint256",
            "name": "genesis",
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
            "internalType": "uint256",
            "name": "week",
            "type": "uint256"
          },
          {
            "internalType": "uint16",
            "name": "multiplierBp",
            "type": "uint16"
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
        "internalType": "struct ProductLens.ProductView",
        "name": "v",
        "type": "tuple"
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
    "name": "productPage",
    "outputs": [
      {
        "components": [
          {
            "internalType": "address",
            "name": "staking",
            "type": "address"
          },
          {
            "internalType": "address",
            "name": "stakeToken",
            "type": "address"
          },
          {
            "internalType": "address",
            "name": "rewardToken",
            "type": "address"
          },
          {
            "internalType": "string",
            "name": "name",
            "type": "string"
          },
          {
            "internalType": "string",
            "name": "symbol",
            "type": "string"
          },
          {
            "internalType": "uint8",
            "name": "decimals",
            "type": "uint8"
          },
          {
            "internalType": "uint256",
            "name": "totalSupply",
            "type": "uint256"
          },
          {
            "internalType": "address",
            "name": "pair",
            "type": "address"
          },
          {
            "internalType": "bool",
            "name": "confirmed",
            "type": "bool"
          },
          {
            "internalType": "address",
            "name": "keyStaking",
            "type": "address"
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
            "internalType": "uint256",
            "name": "genesis",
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
            "internalType": "uint256",
            "name": "week",
            "type": "uint256"
          },
          {
            "internalType": "uint16",
            "name": "multiplierBp",
            "type": "uint16"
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
        "internalType": "struct ProductLens.ProductView[]",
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
  }
]
