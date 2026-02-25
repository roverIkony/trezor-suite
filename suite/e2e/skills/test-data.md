# Test Data and Fixtures Organization

> **When to use**: Organize test data whenever tests require shared constants, API responses, or mock server responses. Use fixtures for data that tests reference but shouldn't hardcode; use fixtures for data that multiple tests share or that requires setup/teardown.
> **Prerequisites**: [./fixtures.md](fixtures.md) for fixture patterns.

## Directory Structure

```
fixtures/
├── metadata/                    # Device metadata & sync data
│   ├── default-metadata-ids.ts  # Wallet/address metadata constants
│   └── suite-sync-data.ts       # Sync test data (accounts, secrets)
├── invity/                      # Trading API responses
│   ├── buy/, sell/, swap/       # Exchange endpoints
│   ├── index.ts                 # Main export
│   └── types.ts                 # Response types
├── staking/                     # Staking transaction fixtures
│   ├── sol-*.json              # Solana staking data
│   └── eth-*.json              # Ethereum staking data
└── btcTest.csv                  # Bitcoin test transactions
    solana-responses.ts          # Solana API responses
    promoBannerFixture.ts        # Marketing banner test data
```

## Data Categories

### 1. API Response Fixtures (Blockbook, Invity)

**Location**: `fixtures/invity/`, `fixtures/staking/` (JSON or TypeScript)

```typescript
// fixtures/invity/buy/index.ts
export const buyResponse = {
    data: [
        {
            exchange: 'CoinGecko',
            policyName: '...',
            paymentMethods: [...],
        },
    ],
};

// Usage in test
test('buy flow', async ({ tradingMock }) => {
    await tradingMock.setByPayload(buyResponse);
});
```

**Categories**:

- **Blockbook**: Address histories, UTXOs, transactions (auto-generated from regtest)
- **Invity**: Exchange quotes, rates, offers (structured JSON)
- **Staking**: Transaction simulations (ADA, ETH, Solana)

### 2. Device Metadata (Labels, Address Info)

**Location**: `fixtures/metadata/`

```typescript
// fixtures/metadata/suite-sync-data.ts
export const accountSeed = '...'; // Account derivation seed
export const ownerSecret = '...'; // Owner encryption key

// Usage: Metadata sync tests
import { accountSeed, ownerSecret } from '../fixtures/metadata/suite-sync-data';
```

**Content**:

- Wallet/account metadata (names, labels)
- Address metadata (custom labels, notes)
- Sync credentials and encryption keys

## Core Patterns

**Pattern 1: Shared Mock Data**

```typescript
// fixtures/staking/sol-stake-accounts.ts
export const solStakingAccounts = {
    value: { account: { data: [...] } },
};

// tests/staking.test.ts
import { solStakingAccounts } from '../../fixtures/staking/sol-stake-accounts';
test('stake', async ({ page }) => {
    await page.route('**/api/solana/**', (route) => {
        route.abort('blockedbyclient');
    });
});
```

## When to Use Each Format

| Data Type     | Format               | Location              | Reason                   |
| ------------- | -------------------- | --------------------- | ------------------------ |
| API responses | JSON or TS export    | `fixtures/{feature}/` | Large, reusable payloads |
| Metadata      | TypeScript constants | `fixtures/metadata/`  | Type-safe, versioned     |

## Best Practices

1. **Never hardcode sensitive data**: Store mnemonics, keys, API credentials in `.env` or GitHub Secrets
2. **Version fixture data**: Include timestamps or version fields for deprecation tracking
3. **Name clearly**: Use descriptive names (`solStakingAccounts`, not `data1`, `response`)
4. **Keep duplicates minimal**: Share common fixtures across tests to reduce maintenance
5. **Organize by feature**: Group all trading fixtures under `fixtures/invity/`, not scattered
6. **Document non-obvious data**: Add comments explaining what mock responses represent
