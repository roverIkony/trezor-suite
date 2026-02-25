# Locators Strategy - AI Instructions

> **When to use**: Every time you need to find an element on the page.

## Constraints

PRIORITY_1: MUST reuse already defined locators in our Page Objects and Custom Fixtures
PRIORITY_2: MUST use getByTestId() whenever TestID attribute exists
PRIORITY_3: MUST chain to parent if multiple instances exist
PRIORITY_4: MUST use parameterized methods for dynamic values

MUST_NOT: Use CSS classes, XPath indices, or hardcoded text selectors
MUST_NOT: Scatter locators in tests—only in Page Objects
MUST_NOT: Use implicit waits or hardcoded timeouts

## Decision Tree for Locator Selection

Does element have data-testid?
├─ YES → Use getByTestId() [PRIMARY]
├─ NO → HALT: Request TestID be added to component

## Strategy

### PRIMARY: TestID Locators

**RULE:** Apply getByTestId() to ALL elements with data-testid attribute.

**FORMAT:** `@category/subcategory/element[/property]`

**Components:**

- `@` = prefix (required)
- `category` ∈ {staking, trading, wallet, modal, account, send, fee-card} (required)
- `subcategory` = context (form, rewards-item, input) (required)
- `element` = target (date, crypto-amount, button) (required)
- `/property` = variant (with-symbol, amount, high-rate) (optional)

**Valid Examples:**

```typescript
this.page.getByTestId('@staking/rewards-item');
this.page.getByTestId('@trading/form/crypto-input');
this.page.getByTestId('@trading/form/fiat-currency-select/option/czk');
this.page.getByTestId('@fee-card/economy-card');
```

**Page Object Pattern:**

```typescript
export class RewardsList {
    readonly rewardItems: Locator;
    readonly itemDate: Locator;
    readonly itemCryptoAmount: Locator;

    constructor(private readonly page: Page) {
        this.rewardItems = this.page.getByTestId('@staking/rewards-item');
        this.itemDate = this.page.getByTestId('@staking/rewards-item/date');
        this.itemCryptoAmount = this.page.getByTestId('@staking/rewards-item/crypto-amount');
    }
}
```

### SECONDARY: Chained Locators

**When:** Multiple elements match same testid pattern
**Do:** Get parent first, then query child within context

```typescript
const modal = this.page.getByTestId('@trading/selected-offer');
const provider = modal.getByTestId('@trading/form/info/provider');
```

**When NOT to use:** If unique testid exists without parent—use PRIMARY strategy directly.

### TERTIARY: Parameterized Locators

**When:** TestID contains dynamic segment (token, currency, code)
**Do:** Parameterize as method returning Locator

```typescript
readonly countryOption = (code: string) =>
    this.page.getByTestId(`@trading/form/country-select/option/${code}`);

readonly fractionButton = (amount: '10%' | 'Max') =>
    this.page.getByRole('button', { name: amount });

// USAGE
await this.countryOption('CZ').click();
await this.fractionButton('Max').click();
```

---

## Forbidden Patterns (MUST_NOT)

❌ CSS class selectors – Breaks on CSS refactor

```typescript
this.page.locator('.button-primary');
```

❌ XPath with indices – Brittle, breaks on DOM changes

```typescript
this.page.locator('//button[3]');
```

❌ Text-only selectors – Fragile to copy/i18n changes

```typescript
this.page.getByText('Claim Rewards').click();
```

❌ Hardcoded timeouts – Unreliable, causes flaky tests

```typescript
await page.waitForTimeout(2000);
```

---

## Naming Rules (MUST_FOLLOW)

✅ VALID: `@staking/rewards-item`, `@trading/form/crypto-input`, `@fee-card/economy-rate`
❌ INVALID: `rewards-item`, `@rewards-item`, `@trading/input`, `@staking/rewardsItem`

**Regex validation:** `^@[a-z-]+/[a-z-]+/[a-z-]+(/[a-z0-9-]+)?$`

**Valid categories:** staking, trading, wallet, modal, account, send, fee-card

---
