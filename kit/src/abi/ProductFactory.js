export default [
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "romul_",
        "type": "address"
      },
      {
        "internalType": "address",
        "name": "dai_",
        "type": "address"
      },
      {
        "internalType": "address",
        "name": "basePair_",
        "type": "address"
      },
      {
        "internalType": "address",
        "name": "pairFactory_",
        "type": "address"
      },
      {
        "internalType": "address",
        "name": "marketing_",
        "type": "address"
      },
      {
        "internalType": "address",
        "name": "rootStaking_",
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
    "inputs": [
      {
        "internalType": "address",
        "name": "target",
        "type": "address"
      }
    ],
    "name": "AddressEmptyCode",
    "type": "error"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "account",
        "type": "address"
      }
    ],
    "name": "AddressInsufficientBalance",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "AlreadyOpen",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "BadBasePair",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "BadLockTerm",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "BadLpShares",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "BadMinAmount",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "BadName",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "BadProfile",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "BadRate",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "BadRootStaking",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "BadSupply",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "BadSymbol",
    "type": "error"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "level",
        "type": "uint256"
      }
    ],
    "name": "BadThreshold",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "BadVault",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "CreatorShareTooHigh",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "EmptyBasePair",
    "type": "error"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "daiValue",
        "type": "uint256"
      }
    ],
    "name": "EntryTooSmall",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "FailedInnerCall",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "KeyWithoutProgram",
    "type": "error"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "rewards",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "required",
        "type": "uint256"
      }
    ],
    "name": "NotCovered",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "NotTeam",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "NotTreasury",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "OverAllocated",
    "type": "error"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "pair",
        "type": "address"
      }
    ],
    "name": "PairInUse",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "ReservedSymbol",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "ReservedWord",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "RewardsBelowFloor",
    "type": "error"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "token",
        "type": "address"
      }
    ],
    "name": "SafeERC20FailedOperation",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "SymbolTaken",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "ThresholdAboveSupply",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "ThresholdsNotZero",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "TooManyLocks",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "UnknownProduct",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "ZeroAddress",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "ZeroLockShare",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "ZeroPairShare",
    "type": "error"
  },
  {
    "anonymous": false,
    "inputs": [],
    "name": "Opened",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "creator",
        "type": "address"
      },
      {
        "indexed": true,
        "internalType": "address",
        "name": "token",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "address",
        "name": "pair",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "address",
        "name": "staking",
        "type": "address"
      }
    ],
    "name": "ProductCreated",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "account",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "bool",
        "name": "enabled",
        "type": "bool"
      }
    ],
    "name": "TeamSet",
    "type": "event"
  },
  {
    "inputs": [],
    "name": "CREATOR_K",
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
    "name": "LOAD_BP",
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
    "name": "MAX_LOCKS",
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
    "name": "MAX_LOCK_YEARS",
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
    "name": "MAX_RATE_BP",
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
    "name": "MAX_SUPPLY",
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
    "name": "MIN_ENTRY_DAI",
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
    "name": "MIN_RATE_BP",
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
    "name": "MIN_REWARDS_BP",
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
    "name": "MIN_SUPPLY",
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
    "name": "PROTOCOL_BP",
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
    "name": "YEAR",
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
    "name": "basePair",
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
        "components": [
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
            "internalType": "uint256",
            "name": "supply",
            "type": "uint256"
          },
          {
            "internalType": "uint256",
            "name": "minAmount",
            "type": "uint256"
          },
          {
            "internalType": "uint256",
            "name": "romulAmount",
            "type": "uint256"
          },
          {
            "internalType": "uint8",
            "name": "profile",
            "type": "uint8"
          },
          {
            "internalType": "uint16",
            "name": "rateBp",
            "type": "uint16"
          },
          {
            "internalType": "uint16",
            "name": "pairBp",
            "type": "uint16"
          },
          {
            "internalType": "uint16",
            "name": "handBp",
            "type": "uint16"
          },
          {
            "components": [
              {
                "internalType": "address",
                "name": "recipient",
                "type": "address"
              },
              {
                "internalType": "uint16",
                "name": "bp",
                "type": "uint16"
              },
              {
                "internalType": "uint8",
                "name": "termYears",
                "type": "uint8"
              }
            ],
            "internalType": "struct ProductFactory.Lock[]",
            "name": "locks",
            "type": "tuple[]"
          },
          {
            "internalType": "uint16[20]",
            "name": "shareBp",
            "type": "uint16[20]"
          },
          {
            "internalType": "bool",
            "name": "keyRomul",
            "type": "bool"
          },
          {
            "internalType": "uint256[20]",
            "name": "thresholds",
            "type": "uint256[20]"
          },
          {
            "internalType": "uint16",
            "name": "lpBurnBp",
            "type": "uint16"
          },
          {
            "components": [
              {
                "internalType": "address",
                "name": "recipient",
                "type": "address"
              },
              {
                "internalType": "uint16",
                "name": "bp",
                "type": "uint16"
              },
              {
                "internalType": "uint8",
                "name": "termYears",
                "type": "uint8"
              }
            ],
            "internalType": "struct ProductFactory.Lock[]",
            "name": "lpLocks",
            "type": "tuple[]"
          },
          {
            "internalType": "bool",
            "name": "startChain",
            "type": "bool"
          }
        ],
        "internalType": "struct ProductFactory.Params",
        "name": "p",
        "type": "tuple"
      }
    ],
    "name": "create",
    "outputs": [
      {
        "internalType": "address",
        "name": "token",
        "type": "address"
      }
    ],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "dai",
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
    "name": "deployer",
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
        "name": "",
        "type": "address"
      }
    ],
    "name": "isAsset",
    "outputs": [
      {
        "internalType": "bool",
        "name": "",
        "type": "bool"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "isOpen",
    "outputs": [
      {
        "internalType": "bool",
        "name": "",
        "type": "bool"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "",
        "type": "address"
      }
    ],
    "name": "isTeam",
    "outputs": [
      {
        "internalType": "bool",
        "name": "",
        "type": "bool"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "marketing",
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
    "name": "open",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "pairFactory",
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
        "name": "index",
        "type": "uint256"
      }
    ],
    "name": "productAt",
    "outputs": [
      {
        "components": [
          {
            "internalType": "address",
            "name": "creator",
            "type": "address"
          },
          {
            "internalType": "address",
            "name": "token",
            "type": "address"
          },
          {
            "internalType": "address",
            "name": "pair",
            "type": "address"
          },
          {
            "internalType": "address",
            "name": "staking",
            "type": "address"
          },
          {
            "internalType": "address",
            "name": "treasuryLock",
            "type": "address"
          },
          {
            "internalType": "address[]",
            "name": "tokenLocks",
            "type": "address[]"
          },
          {
            "internalType": "address[]",
            "name": "lpLocks",
            "type": "address[]"
          },
          {
            "internalType": "uint16",
            "name": "rateBp",
            "type": "uint16"
          },
          {
            "internalType": "uint256",
            "name": "rewards",
            "type": "uint256"
          },
          {
            "internalType": "uint256",
            "name": "partnerBudget",
            "type": "uint256"
          },
          {
            "internalType": "uint256[20]",
            "name": "thresholds",
            "type": "uint256[20]"
          },
          {
            "components": [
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
                "internalType": "uint256",
                "name": "supply",
                "type": "uint256"
              },
              {
                "internalType": "uint256",
                "name": "minAmount",
                "type": "uint256"
              },
              {
                "internalType": "uint256",
                "name": "romulAmount",
                "type": "uint256"
              },
              {
                "internalType": "uint8",
                "name": "profile",
                "type": "uint8"
              },
              {
                "internalType": "uint16",
                "name": "rateBp",
                "type": "uint16"
              },
              {
                "internalType": "uint16",
                "name": "pairBp",
                "type": "uint16"
              },
              {
                "internalType": "uint16",
                "name": "handBp",
                "type": "uint16"
              },
              {
                "components": [
                  {
                    "internalType": "address",
                    "name": "recipient",
                    "type": "address"
                  },
                  {
                    "internalType": "uint16",
                    "name": "bp",
                    "type": "uint16"
                  },
                  {
                    "internalType": "uint8",
                    "name": "termYears",
                    "type": "uint8"
                  }
                ],
                "internalType": "struct ProductFactory.Lock[]",
                "name": "locks",
                "type": "tuple[]"
              },
              {
                "internalType": "uint16[20]",
                "name": "shareBp",
                "type": "uint16[20]"
              },
              {
                "internalType": "bool",
                "name": "keyRomul",
                "type": "bool"
              },
              {
                "internalType": "uint256[20]",
                "name": "thresholds",
                "type": "uint256[20]"
              },
              {
                "internalType": "uint16",
                "name": "lpBurnBp",
                "type": "uint16"
              },
              {
                "components": [
                  {
                    "internalType": "address",
                    "name": "recipient",
                    "type": "address"
                  },
                  {
                    "internalType": "uint16",
                    "name": "bp",
                    "type": "uint16"
                  },
                  {
                    "internalType": "uint8",
                    "name": "termYears",
                    "type": "uint8"
                  }
                ],
                "internalType": "struct ProductFactory.Lock[]",
                "name": "lpLocks",
                "type": "tuple[]"
              },
              {
                "internalType": "bool",
                "name": "startChain",
                "type": "bool"
              }
            ],
            "internalType": "struct ProductFactory.Params",
            "name": "params",
            "type": "tuple"
          }
        ],
        "internalType": "struct ProductFactory.Product",
        "name": "",
        "type": "tuple"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "productCount",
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
        "name": "token",
        "type": "address"
      }
    ],
    "name": "productOf",
    "outputs": [
      {
        "components": [
          {
            "internalType": "address",
            "name": "creator",
            "type": "address"
          },
          {
            "internalType": "address",
            "name": "token",
            "type": "address"
          },
          {
            "internalType": "address",
            "name": "pair",
            "type": "address"
          },
          {
            "internalType": "address",
            "name": "staking",
            "type": "address"
          },
          {
            "internalType": "address",
            "name": "treasuryLock",
            "type": "address"
          },
          {
            "internalType": "address[]",
            "name": "tokenLocks",
            "type": "address[]"
          },
          {
            "internalType": "address[]",
            "name": "lpLocks",
            "type": "address[]"
          },
          {
            "internalType": "uint16",
            "name": "rateBp",
            "type": "uint16"
          },
          {
            "internalType": "uint256",
            "name": "rewards",
            "type": "uint256"
          },
          {
            "internalType": "uint256",
            "name": "partnerBudget",
            "type": "uint256"
          },
          {
            "internalType": "uint256[20]",
            "name": "thresholds",
            "type": "uint256[20]"
          },
          {
            "components": [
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
                "internalType": "uint256",
                "name": "supply",
                "type": "uint256"
              },
              {
                "internalType": "uint256",
                "name": "minAmount",
                "type": "uint256"
              },
              {
                "internalType": "uint256",
                "name": "romulAmount",
                "type": "uint256"
              },
              {
                "internalType": "uint8",
                "name": "profile",
                "type": "uint8"
              },
              {
                "internalType": "uint16",
                "name": "rateBp",
                "type": "uint16"
              },
              {
                "internalType": "uint16",
                "name": "pairBp",
                "type": "uint16"
              },
              {
                "internalType": "uint16",
                "name": "handBp",
                "type": "uint16"
              },
              {
                "components": [
                  {
                    "internalType": "address",
                    "name": "recipient",
                    "type": "address"
                  },
                  {
                    "internalType": "uint16",
                    "name": "bp",
                    "type": "uint16"
                  },
                  {
                    "internalType": "uint8",
                    "name": "termYears",
                    "type": "uint8"
                  }
                ],
                "internalType": "struct ProductFactory.Lock[]",
                "name": "locks",
                "type": "tuple[]"
              },
              {
                "internalType": "uint16[20]",
                "name": "shareBp",
                "type": "uint16[20]"
              },
              {
                "internalType": "bool",
                "name": "keyRomul",
                "type": "bool"
              },
              {
                "internalType": "uint256[20]",
                "name": "thresholds",
                "type": "uint256[20]"
              },
              {
                "internalType": "uint16",
                "name": "lpBurnBp",
                "type": "uint16"
              },
              {
                "components": [
                  {
                    "internalType": "address",
                    "name": "recipient",
                    "type": "address"
                  },
                  {
                    "internalType": "uint16",
                    "name": "bp",
                    "type": "uint16"
                  },
                  {
                    "internalType": "uint8",
                    "name": "termYears",
                    "type": "uint8"
                  }
                ],
                "internalType": "struct ProductFactory.Lock[]",
                "name": "lpLocks",
                "type": "tuple[]"
              },
              {
                "internalType": "bool",
                "name": "startChain",
                "type": "bool"
              }
            ],
            "internalType": "struct ProductFactory.Params",
            "name": "params",
            "type": "tuple"
          }
        ],
        "internalType": "struct ProductFactory.Product",
        "name": "",
        "type": "tuple"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint8",
        "name": "id",
        "type": "uint8"
      }
    ],
    "name": "profile",
    "outputs": [
      {
        "internalType": "uint16[]",
        "name": "multiplierBp",
        "type": "uint16[]"
      },
      {
        "internalType": "uint16",
        "name": "rateBp",
        "type": "uint16"
      }
    ],
    "stateMutability": "pure",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "romul",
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
    "name": "rootStaking",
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
        "name": "account",
        "type": "address"
      },
      {
        "internalType": "bool",
        "name": "enabled",
        "type": "bool"
      }
    ],
    "name": "setTeam",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "string",
        "name": "symbol",
        "type": "string"
      }
    ],
    "name": "symbolTaken",
    "outputs": [
      {
        "internalType": "bool",
        "name": "",
        "type": "bool"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "treasury",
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
  }
]
