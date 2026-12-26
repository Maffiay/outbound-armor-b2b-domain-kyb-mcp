// Auto-generated from data/live-snapshot.json (captured 2026-12-26T15:31:08.091Z)
export const LIVE_SNAPSHOT = {
  "captured_at": "2026-12-26T15:31:08.091Z",
  "sources": {
    "agent_network": "https://api.agentsonintents.com/v1/network",
    "agent_release": "https://api.agentsonintents.com/v1/releases/latest",
    "agent_tokens": "https://api.agentsonintents.com/v1/tokens",
    "one_click_tokens": "https://1click.chaindefuser.com/v0/tokens"
  },
  "counts": {
    "agent_tokens_total": 266,
    "agent_bsc_active": 39,
    "one_click_tokens_total": 235,
    "one_click_chains_total": 39
  },
  "network": {
    "network": "mainnet",
    "contract_id": "outlayer.near",
    "supported_owner_types": [
      "near",
      "passkey"
    ],
    "status": {
      "overall": "operational",
      "checked_at": "2026-12-26T15:31:08.091Z",
      "components": [
        {
          "id": "one_click",
          "status": "operational",
          "reason": null,
          "affects": [
            "swap",
            "limit_order",
            "withdraw",
            "deposit"
          ],
          "since": "2026-12-25T18:59:07.878Z",
          "checked_at": "2026-12-26T15:31:08.441Z"
        },
        {
          "id": "custody",
          "status": "operational",
          "reason": null,
          "affects": [
            "swap",
            "limit_order",
            "withdraw",
            "transfer",
            "shield",
            "unshield",
            "deposit",
            "owner_intents",
            "balances"
          ],
          "since": "2026-12-22T17:06:06.054Z",
          "checked_at": "2026-12-26T15:31:08.339Z"
        },
        {
          "id": "near",
          "status": "operational",
          "reason": null,
          "affects": [
            "owner_intents",
            "balances"
          ],
          "since": "2026-12-26T10:04:07.946Z",
          "checked_at": "2026-12-26T15:31:08.091Z"
        }
      ]
    }
  },
  "release": {
    "version": "1.11.0",
    "status": "active",
    "type": "standard",
    "announced_at": "2026-12-09T07:33:47.000Z",
    "effective_at": "2026-12-09T08:33:47.000Z",
    "notice_hours": 1,
    "changes": [
      "Fix false KMS host maintenance alerts in Grafana",
      "API reference: a NEAR owner account's nep366 intents run one at a time",
      "Add agent creation latency benchmarks for production and beta",
      "Work with OutLayer before and after its five-field vote release"
    ],
    "breaking_changes": false,
    "action_required": false,
    "compose_hash": "85b7b6272702b457a0d09b19bfa3e272627a2bd0c58b38521289f43b480c12e8",
    "manifest_digest": "sha256:11bd241f040701beb3506a9455c665d0b0fa15460cb4eceefc5fe63c1a56b7d2",
    "revision": "32056b02f6c74daa2cfe6293883acec05dbdc421",
    "images": {
      "server": "sha256:4e63b17a046e54440d842bdc23d6af6ae49c26bcadbd883888d2ec3349c97fcb",
      "backup": "sha256:ec3b5879bd73ba5ba62142550284fbcb91960f44e7ee97b24806388e6d7bef9c",
      "attestation": "sha256:25a8e1e4dcbb0fb693eab4fefd6420c02f22ce69cd5a0b7d595201c8861bc4cf",
      "edge": "sha256:80efcc1d6c1c828d937762f21e3874a02d3363f26ac6ccc682cb9a98c425a281"
    },
    "expedite": null
  },
  "bsc_tokens": [
    {
      "asset_id": "nep141:bnb-0x08ce97f3d5cf11e577d091ab048bc5e2eae3fabb.omdep.near",
      "symbol": "AGGon",
      "decimals": 18,
      "blockchain": "bsc",
      "price": 100.40490078397569,
      "price_updated_at": "2026-12-26T15:30:30.951Z",
      "price_expires_at": "2026-12-26T15:40:30.951Z"
    },
    {
      "asset_id": "nep141:bnb.omdep.near",
      "symbol": "BNB",
      "decimals": 18,
      "blockchain": "bsc",
      "price": 466.51,
      "price_updated_at": "2026-12-26T15:30:30.951Z",
      "price_expires_at": "2026-12-26T15:40:30.951Z"
    },
    {
      "asset_id": "1cs_v1:bsc:bep20:0x5382555840ef9f54ef6d3ee5da60f12bcabf4b87",
      "symbol": "nrUsdt",
      "decimals": 18,
      "blockchain": "bsc",
      "price": 0.999275,
      "price_updated_at": "2026-12-26T15:30:30.951Z",
      "price_expires_at": "2026-12-26T15:40:30.951Z"
    },
    {
      "asset_id": "nep141:bnb-0xa528caaa2f96090e379d43f90834c75df54d6e74.omdep.near",
      "symbol": "INTCon",
      "decimals": 18,
      "blockchain": "bsc",
      "price": 56.565,
      "price_updated_at": "2026-12-26T15:30:30.951Z",
      "price_expires_at": "2026-12-26T15:40:30.951Z"
    },
    {
      "asset_id": "nep141:bnb-0x0574e53f8214d0402c8388b4402113a74354d1b0.omdep.near",
      "symbol": "BRAINon",
      "decimals": 18,
      "blockchain": "bsc",
      "price": 4.162959,
      "price_updated_at": "2026-12-26T15:30:30.951Z",
      "price_expires_at": "2026-12-26T15:40:30.951Z"
    },
    {
      "asset_id": "nep141:bnb-0x000ae314e2a2172a039b26378814c252734f556a.omdep.near",
      "symbol": "ASTER",
      "decimals": 18,
      "blockchain": "bsc",
      "price": 0.400702,
      "price_updated_at": "2026-12-26T15:30:30.951Z",
      "price_expires_at": "2026-12-26T15:40:30.951Z"
    },
    {
      "asset_id": "nep141:bnb-0x1501ec83ffef405b4331cc4f73277a40fb0c627d.omdep.near",
      "symbol": "MRVLon",
      "decimals": 18,
      "blockchain": "bsc",
      "price": 159.59585856366374,
      "price_updated_at": "2026-12-26T15:30:30.951Z",
      "price_expires_at": "2026-12-26T15:40:30.951Z"
    },
    {
      "asset_id": "nep141:bnb-0x50436ec45316a98e72b03ead5752e8543f11ec09.omdep.near",
      "symbol": "MAG7Xon",
      "decimals": 18,
      "blockchain": "bsc",
      "price": 4.801479,
      "price_updated_at": "2026-12-26T15:30:30.951Z",
      "price_expires_at": "2026-12-26T15:40:30.951Z"
    },
    {
      "asset_id": "nep141:bnb-0x2ac26ec236df5d1d2ad1a6dd4e448a90e45dc35d.omdep.near",
      "symbol": "TIPon",
      "decimals": 18,
      "blockchain": "bsc",
      "price": 109.53959485330947,
      "price_updated_at": "2026-12-26T15:30:30.951Z",
      "price_expires_at": "2026-12-26T15:40:30.951Z"
    },
    {
      "asset_id": "nep141:bnb-0xc008c5f579ec1450f20099c39f587547e27c7523.omdep.near",
      "symbol": "SGOVon",
      "decimals": 18,
      "blockchain": "bsc",
      "price": 103.50673398671934,
      "price_updated_at": "2026-12-26T15:30:30.951Z",
      "price_expires_at": "2026-12-26T15:40:30.951Z"
    },
    {
      "asset_id": "nep141:bnb-0x1fa4a73a3f0133f0025378af00236f3abdee5d63.omdep.near",
      "symbol": "NEAR",
      "decimals": 18,
      "blockchain": "bsc",
      "price": 2.22,
      "price_updated_at": "2026-12-26T15:30:30.951Z",
      "price_expires_at": "2026-12-26T15:40:30.951Z"
    },
    {
      "asset_id": "nep141:bnb-0x4553cfe1c09f37f38b12dc509f676964e392f8fc.omdep.near",
      "symbol": "AMZNon",
      "decimals": 18,
      "blockchain": "bsc",
      "price": 272.745,
      "price_updated_at": "2026-12-26T15:30:30.951Z",
      "price_expires_at": "2026-12-26T15:40:30.951Z"
    },
    {
      "asset_id": "nep141:bnb-0xf78155dc15b838b7577002bc53bbe1041ca48622.omdep.near",
      "symbol": "BLKHIon",
      "decimals": 18,
      "blockchain": "bsc",
      "price": 4.95961,
      "price_updated_at": "2026-12-26T15:30:30.951Z",
      "price_expires_at": "2026-12-26T15:40:30.951Z"
    },
    {
      "asset_id": "nep141:bnb-0x6bfe75d1ad432050ea973c3a3dcd88f02e2444c3.omdep.near",
      "symbol": "MSFTon",
      "decimals": 18,
      "blockchain": "bsc",
      "price": 466.86527646390095,
      "price_updated_at": "2026-12-26T15:30:30.951Z",
      "price_expires_at": "2026-12-26T15:40:30.951Z"
    },
    {
      "asset_id": "nep141:bnb-0xd7df5863a3e742f0c767768cdfcb63f09e0422f6.omdep.near",
      "symbol": "METAon",
      "decimals": 18,
      "blockchain": "bsc",
      "price": 733.0899324960992,
      "price_updated_at": "2026-12-26T15:30:30.951Z",
      "price_expires_at": "2026-12-26T15:40:30.951Z"
    },
    {
      "asset_id": "nep141:bnb-0x608593d17a2decbbc4399e4185be4922f97ed32e.omdep.near",
      "symbol": "USDY",
      "decimals": 18,
      "blockchain": "bsc",
      "price": 1.16,
      "price_updated_at": "2026-12-26T15:30:30.951Z",
      "price_expires_at": "2026-12-26T15:40:30.951Z"
    },
    {
      "asset_id": "nep141:bnb-0x2f20d5dfbaffa3e6351e06b8b18059747cd7ee72.omdep.near",
      "symbol": "YLD8on",
      "decimals": 18,
      "blockchain": "bsc",
      "price": 4.87289,
      "price_updated_at": "2026-12-26T15:30:30.951Z",
      "price_expires_at": "2026-12-26T15:40:30.951Z"
    },
    {
      "asset_id": "nep141:bnb-0xfa9a1e901085e269f6d428f79cd5252d8b919344.omdep.near",
      "symbol": "GLDon",
      "decimals": 18,
      "blockchain": "bsc",
      "price": 334.152179,
      "price_updated_at": "2026-12-26T15:30:30.951Z",
      "price_expires_at": "2026-12-26T15:40:30.951Z"
    },
    {
      "asset_id": "nep141:bnb-0x55d398326f99059ff775485246999027b3197955.omdep.near",
      "symbol": "USDT",
      "decimals": 18,
      "blockchain": "bsc",
      "price": 0.999275,
      "price_updated_at": "2026-12-26T15:30:30.951Z",
      "price_expires_at": "2026-12-26T15:40:30.951Z"
    },
    {
      "asset_id": "nep141:bnb-0xa9ee28c80f960b889dfbd1902055218cba016f75.omdep.near",
      "symbol": "NVDAon",
      "decimals": 18,
      "blockchain": "bsc",
      "price": 141.41452000728054,
      "price_updated_at": "2026-12-26T15:30:30.951Z",
      "price_expires_at": "2026-12-26T15:40:30.951Z"
    },
    {
      "asset_id": "nep141:bnb-0x1f8955e640cbd9abc3c3bb408c9e2e1f5f20dfe6.omdep.near",
      "symbol": "USDon",
      "decimals": 18,
      "blockchain": "bsc",
      "price": null,
      "price_updated_at": null,
      "price_expires_at": null
    },
    {
      "asset_id": "nep141:bnb-0x390a684ef9cade28a7ad0dfa61ab1eb3842618c4.omdep.near",
      "symbol": "AAPLon",
      "decimals": 18,
      "blockchain": "bsc",
      "price": 345.9417811600831,
      "price_updated_at": "2026-12-26T15:30:30.951Z",
      "price_expires_at": "2026-12-26T15:40:30.951Z"
    },
    {
      "asset_id": "nep141:bnb-0x0cfd1030e2431e0fa15d4cc3f3e43076fe93f8f9.omdep.near",
      "symbol": "YLD5on",
      "decimals": 18,
      "blockchain": "bsc",
      "price": 4.980437,
      "price_updated_at": "2026-12-26T15:30:30.951Z",
      "price_expires_at": "2026-12-26T15:40:30.951Z"
    },
    {
      "asset_id": "nep141:bnb-0xe4bd77247671746caa3119e9feaa146f8a4ee237.omdep.near",
      "symbol": "BLKGRWon",
      "decimals": 18,
      "blockchain": "bsc",
      "price": 4.664367,
      "price_updated_at": "2026-12-26T15:30:30.951Z",
      "price_expires_at": "2026-12-26T15:40:30.951Z"
    },
    {
      "asset_id": "nep141:bnb-0x343ccbc9f8409f862008b7abebfff20ecf935c75.omdep.near",
      "symbol": "ANTon",
      "decimals": 18,
      "blockchain": "bsc",
      "price": 157.235,
      "price_updated_at": "2026-12-26T15:30:30.951Z",
      "price_expires_at": "2026-12-26T15:40:30.951Z"
    },
    {
      "asset_id": "nep141:bnb-0x8b872732b07be325a8803cdb480d9d20b6f8d11b.omdep.near",
      "symbol": "SLVon",
      "decimals": 18,
      "blockchain": "bsc",
      "price": 38.629184,
      "price_updated_at": "2026-12-26T15:30:30.951Z",
      "price_expires_at": "2026-12-26T15:40:30.951Z"
    },
    {
      "asset_id": "nep141:bnb-0x6a708ead771238919d85930b5a0f10454e1c331a.omdep.near",
      "symbol": "SPYon",
      "decimals": 18,
      "blockchain": "bsc",
      "price": 748.2403386775843,
      "price_updated_at": "2026-12-26T15:30:30.951Z",
      "price_expires_at": "2026-12-26T15:40:30.951Z"
    },
    {
      "asset_id": "nep141:bnb-0x992879cd8ce0c312d98648875b5a8d6d042cbf34.omdep.near",
      "symbol": "CRCLon",
      "decimals": 18,
      "blockchain": "bsc",
      "price": 48.045,
      "price_updated_at": "2026-12-26T15:30:30.951Z",
      "price_expires_at": "2026-12-26T15:40:30.951Z"
    },
    {
      "asset_id": "nep141:bnb-0x510ad22d8c956dcc20f68932861f54a591001283.omdep.near",
      "symbol": "SWEAT",
      "decimals": 18,
      "blockchain": "bsc",
      "price": 0.0000263,
      "price_updated_at": "2026-12-26T15:30:30.951Z",
      "price_expires_at": "2026-12-26T15:40:30.951Z"
    },
    {
      "asset_id": "nep141:bnb-0x091fc7778e6932d4009b087b191d1ee3bac5729a.omdep.near",
      "symbol": "GOOGLon",
      "decimals": 18,
      "blockchain": "bsc",
      "price": 291.52772623006865,
      "price_updated_at": "2026-12-26T15:30:30.951Z",
      "price_expires_at": "2026-12-26T15:40:30.951Z"
    },
    {
      "asset_id": "nep141:bnb-0x0cde6936d305d5b34667fc46425e852efd73559a.omdep.near",
      "symbol": "QQQon",
      "decimals": 18,
      "blockchain": "bsc",
      "price": 682.8027402430682,
      "price_updated_at": "2026-12-26T15:30:30.951Z",
      "price_expires_at": "2026-12-26T15:40:30.951Z"
    },
    {
      "asset_id": "nep141:bnb-0xe658c62195f32bc53226e7e2642e3d76b4382fb8.omdep.near",
      "symbol": "BLKDIGon",
      "decimals": 18,
      "blockchain": "bsc",
      "price": 4.730842,
      "price_updated_at": "2026-12-26T15:30:30.951Z",
      "price_expires_at": "2026-12-26T15:40:30.951Z"
    },
    {
      "asset_id": "nep141:bnb-0x4c067de26475e1cefee8b8d1f6e2266b33a2372e.omdep.near",
      "symbol": "RHEA",
      "decimals": 18,
      "blockchain": "bsc",
      "price": 0.02424557,
      "price_updated_at": "2026-12-26T15:30:30.951Z",
      "price_expires_at": "2026-12-26T15:40:30.951Z"
    },
    {
      "asset_id": "nep141:bnb-0x19601179a60f55ff6636f5d1a8b6671053bd60a8.omdep.near",
      "symbol": "HOODon",
      "decimals": 18,
      "blockchain": "bsc",
      "price": 76.650143,
      "price_updated_at": "2026-12-26T15:30:30.951Z",
      "price_expires_at": "2026-12-26T15:40:30.951Z"
    },
    {
      "asset_id": "nep141:bnb-0x2494b603319d4d9f9715c9f4496d9e0364b59d93.omdep.near",
      "symbol": "TSLAon",
      "decimals": 18,
      "blockchain": "bsc",
      "price": 392.925,
      "price_updated_at": "2026-12-26T15:30:30.951Z",
      "price_expires_at": "2026-12-26T15:40:30.951Z"
    },
    {
      "asset_id": "1cs_v1:bsc:bep20:0x1a6659d434482a2b1694098c6757a62a8619cf12",
      "symbol": "AURORA",
      "decimals": 18,
      "blockchain": "bsc",
      "price": 0.02370002,
      "price_updated_at": "2026-12-26T15:30:30.951Z",
      "price_expires_at": "2026-12-26T15:40:30.951Z"
    },
    {
      "asset_id": "nep141:bnb-0x8ac76a51cc950d9822d68b83fe1ad97b32cd580d.omdep.near",
      "symbol": "USDC",
      "decimals": 18,
      "blockchain": "bsc",
      "price": 0.999652,
      "price_updated_at": "2026-12-26T15:30:30.951Z",
      "price_expires_at": "2026-12-26T15:40:30.951Z"
    },
    {
      "asset_id": "nep141:bnb-0xcb2a0f46f67dc4c58a316f1c008edef5c2311795.omdep.near",
      "symbol": "IAUon",
      "decimals": 18,
      "blockchain": "bsc",
      "price": 68.170221,
      "price_updated_at": "2026-12-26T15:30:30.951Z",
      "price_expires_at": "2026-12-26T15:40:30.951Z"
    },
    {
      "asset_id": "nep141:bnb-0xf69e40069ac227c11459e3f4e8a446b3401616b6.omdep.near",
      "symbol": "TLTon",
      "decimals": 18,
      "blockchain": "bsc",
      "price": 84.5307680671786,
      "price_updated_at": "2026-12-26T15:30:30.951Z",
      "price_expires_at": "2026-12-26T15:40:30.951Z"
    }
  ],
  "cross_chain_tokens": [
    {
      "asset_id": "nep141:base-0x833589fcd6edb6e08f4c7c32d4f71b54bda02913.omft.near",
      "symbol": "USDC",
      "decimals": 6,
      "blockchain": "base",
      "price": 0.999652,
      "price_updated_at": "2026-12-26T15:30:30.951Z",
      "price_expires_at": "2026-12-26T15:40:30.951Z"
    },
    {
      "asset_id": "nep141:eth.bridge.near",
      "symbol": "ETH",
      "decimals": 18,
      "blockchain": "near",
      "price": 1577.22,
      "price_updated_at": "2026-12-26T15:30:30.951Z",
      "price_expires_at": "2026-12-26T15:40:30.951Z"
    },
    {
      "asset_id": "nep141:sol-5ce3bf3a31af18be40ba30f721101b4341690186.omft.near",
      "symbol": "USDC",
      "decimals": 6,
      "blockchain": "sol",
      "price": 0.999652,
      "price_updated_at": "2026-12-26T15:30:30.951Z",
      "price_expires_at": "2026-12-26T15:40:30.951Z"
    },
    {
      "asset_id": "nep141:usdt.tether-token.near",
      "symbol": "USDT",
      "decimals": 6,
      "blockchain": "near",
      "price": 0.999275,
      "price_updated_at": "2026-12-26T15:30:30.951Z",
      "price_expires_at": "2026-12-26T15:40:30.951Z"
    },
    {
      "asset_id": "nep141:eth.omft.near",
      "symbol": "ETH",
      "decimals": 18,
      "blockchain": "eth",
      "price": 1577.22,
      "price_updated_at": "2026-12-26T15:30:30.951Z",
      "price_expires_at": "2026-12-26T15:40:30.951Z"
    },
    {
      "asset_id": "nep141:sol-c800a4bd850783ccb82c2b2c7e84175443606352.omft.near",
      "symbol": "USDT",
      "decimals": 6,
      "blockchain": "sol",
      "price": 0.999275,
      "price_updated_at": "2026-12-26T15:30:30.951Z",
      "price_expires_at": "2026-12-26T15:40:30.951Z"
    },
    {
      "asset_id": "nep141:base.omft.near",
      "symbol": "ETH",
      "decimals": 18,
      "blockchain": "base",
      "price": 1577.22,
      "price_updated_at": "2026-12-26T15:30:30.951Z",
      "price_expires_at": "2026-12-26T15:40:30.951Z"
    },
    {
      "asset_id": "nep141:wrap.near",
      "symbol": "wNEAR",
      "decimals": 24,
      "blockchain": "near",
      "price": 2.22,
      "price_updated_at": "2026-12-26T15:30:30.951Z",
      "price_expires_at": "2026-12-26T15:40:30.951Z"
    },
    {
      "asset_id": "nep141:zec.omft.near",
      "symbol": "ZEC",
      "decimals": 8,
      "blockchain": "zec",
      "price": 808.55,
      "price_updated_at": "2026-12-26T15:30:30.951Z",
      "price_expires_at": "2026-12-26T15:40:30.951Z"
    },
    {
      "asset_id": "1cs_v1:sol:spl:A7bdiYdS5GjqGFtxf17ppRHtDKPkkRqbKtR27dxvQXaS",
      "symbol": "ZEC",
      "decimals": 8,
      "blockchain": "sol",
      "price": 808.55,
      "price_updated_at": "2026-12-26T15:30:30.951Z",
      "price_expires_at": "2026-12-26T15:40:30.951Z"
    },
    {
      "asset_id": "nep141:btc.omft.near",
      "symbol": "BTC",
      "decimals": 8,
      "blockchain": "btc",
      "price": 49383,
      "price_updated_at": "2026-12-26T15:30:30.951Z",
      "price_expires_at": "2026-12-26T15:40:30.951Z"
    },
    {
      "asset_id": "nep141:sol.omft.near",
      "symbol": "SOL",
      "decimals": 9,
      "blockchain": "sol",
      "price": 60.14,
      "price_updated_at": "2026-12-26T15:30:30.951Z",
      "price_expires_at": "2026-12-26T15:40:30.951Z"
    },
    {
      "asset_id": "1cs_v1:near:nep141:zec.omft.near",
      "symbol": "ZEC",
      "decimals": 8,
      "blockchain": "near",
      "price": 808.55,
      "price_updated_at": "2026-12-26T15:30:30.951Z",
      "price_expires_at": "2026-12-26T15:40:30.951Z"
    },
    {
      "asset_id": "nep141:arb-0xaf88d065e77c8cc2239327c5edb3a432268e5831.omft.near",
      "symbol": "USDC",
      "decimals": 6,
      "blockchain": "arb",
      "price": 0.999652,
      "price_updated_at": "2026-12-26T15:30:30.951Z",
      "price_expires_at": "2026-12-26T15:40:30.951Z"
    },
    {
      "asset_id": "nep141:nbtc.bridge.near",
      "symbol": "BTC",
      "decimals": 8,
      "blockchain": "near",
      "price": 49383,
      "price_updated_at": "2026-12-26T15:30:30.951Z",
      "price_expires_at": "2026-12-26T15:40:30.951Z"
    },
    {
      "asset_id": "nep141:eth-0xdac17f958d2ee523a2206206994597c13d831ec7.omft.near",
      "symbol": "USDT",
      "decimals": 6,
      "blockchain": "eth",
      "price": 0.999275,
      "price_updated_at": "2026-12-26T15:30:30.951Z",
      "price_expires_at": "2026-12-26T15:40:30.951Z"
    },
    {
      "asset_id": "1cs_v1:sol:spl:3ZLekZYq2qkZiSpnSvabjit34tUkjSwD1JFuW9as9wBG",
      "symbol": "wNEAR",
      "decimals": 9,
      "blockchain": "sol",
      "price": 2.22,
      "price_updated_at": "2026-12-26T15:30:30.951Z",
      "price_expires_at": "2026-12-26T15:40:30.951Z"
    },
    {
      "asset_id": "nep141:17208628f84f5d6ad33f0da3bbbeb27ffcb398eac501a31bd6ad2011e36133a1",
      "symbol": "USDC",
      "decimals": 6,
      "blockchain": "near",
      "price": 0.999652,
      "price_updated_at": "2026-12-26T15:30:30.951Z",
      "price_expires_at": "2026-12-26T15:40:30.951Z"
    }
  ]
};
