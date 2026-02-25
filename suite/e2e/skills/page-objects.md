# Page Objects: Structure and Patterns

> **When to use**: When building locators or actions for test scenarios. Page objects organize UI interactions into reusable, maintainable classes—avoid scattering `page.getByTestId()` calls throughout tests.
> **Prerequisites**: [./fixtures.md](fixtures.md) for fixture dependency injection patterns.

## Naming Suffixes (Critical)

Use clear suffixes to indicate page object type:

- **`Page`** — Entire page view (DashboardPage, WalletPage, SettingsPage, TradingPage)
- **`Section`** — Part of a page (AnalyticsSection, FeeSection, StakingSection)
- **`Modal`** — Dialog/overlay (ConnectPermissionsModal, TradingConfirmationModal)
- **`Panel`** — Side drawer (GuidePanel)
- **`Prompt`** — Device/system interaction (DevicePrompt)
- **`Input`** — Form component (TrezorInput)

**Wrong**: `UserActions`, `PageHelper`, `Utils` — these obscure intent and break discoverability.

---

## Architecture: Three Patterns

### Pattern 1: Locators as Properties

**Purpose**: Lazy-load locators, reuse across methods, avoid duplication.

```typescript
export class DashboardPage {
    readonly suiteLayout: Locator;
    readonly dashboardHeader: Locator;
    readonly graphRangeSelector = (range: 'day' | 'week' | 'month') =>
        this.page.getByTestId(`@dashboard/graph/range-${range}`);
    readonly walletAtIndex = (index: number) =>
        this.page.getByTestId(`@switch-device/wallet-on-index/${index}`);

    constructor(private readonly page: Page) {
        this.suiteLayout = this.page.getByTestId('@suite-layout/body');
        this.dashboardHeader = this.page.getByRole('heading', { name: 'Dashboard' });
    }
}
```

✅ **Do**: Locator methods return parameterized `Locator` objects  
✅ **Do**: Declare as `readonly` to prevent mutation  
❌ **Don't**: Create locators inside methods (causes repeated queries)

### Pattern 2: Composition via Constructor Injection

Page objects depend on other page objects—inject via constructor.

```typescript
export class TradingPage {
    readonly fees: FeeSection; // Injected sections
    readonly quotes: TradingQuotesSection;
    readonly confirmation: TradingConfirmationModal;

    constructor(
        private page: Page,
        devicePrompt: DevicePrompt,
    ) {
        this.fees = new FeeSection(page);
        this.quotes = new TradingQuotesSection(page);
        this.confirmation = new TradingConfirmationModal(page, devicePrompt);
    }
}
```

✅ **Do**: Compose related page objects in constructor  
✅ **Do**: Let Playwright fixtures handle dependency injection  
❌ **Don't**: Pass page objects as method arguments

### Pattern 3: Methods Decorated with @step()

Every test interaction becomes a reportable step in test output.

```typescript
@step()
async fillBuyForm({
    // ...implementation here
    }
)

// Called from test:
test('buy bitcoin', async ({ tradingPage }) => {
    await tradingPage.fillBuyForm({  // Shows as step: "Fill buy form"
        amount: '100',
    });
});
```

✅ **Do**: Add `@step()` before every public method  
✅ **Do**: Group related actions into methods  
❌ **Don't**: Chain methods without @step between them  
❌ **Don't**: Create methods that do multiple unrelated things

---

## Common Patterns & Anti-Patterns

### ✅ Correct: Dependency Injection

```typescript
export class SettingsPage {
    constructor(
        private readonly page: Page,
        private readonly device: DeviceFixture,
    ) {
        // Device available inside methods when needed
    }

    @step()
    async setPin(newPin: string) {
        // Can use this.device for device interactions
    }
}

// In test:
test('change PIN', async ({ settingsPage }) => {
    // settingsPage fixture already has device injected
    await settingsPage.setPin('1234');
});
```

### ❌ Anti-Pattern: Passing Page as Method Argument

```typescript
// ❌ WRONG
await settingsPage.changePin(page, '1234');

// ✅ CORRECT
await settingsPage.changePin('1234'); // page is constructor dependency
```

### ✅ Correct: Parameterized Locators

```typescript
readonly buyButton = (symbol: string): Locator =>
    this.page.getByTestId(`@dashboard/asset/${symbol}/buy-button`);

// Usage:
await this.buyButton('btc').click();
await this.buyButton('eth').click();
```

### ❌ Anti-Pattern: Dynamic Locators Inside Methods

```typescript
// ❌ WRONG: Creates new locator every call
async buyAsset(symbol: string) {
    const button = this.page.getByTestId(`@dashboard/asset/${symbol}/buy-button`);
    await button.click();
}

// ✅ CORRECT: Reuse parameterized property
async buyAsset(symbol: string) {
    await this.buyButton(symbol).click();
}
```

---

## Testing Page Objects

Page objects should have near-zero logic. When methods contain logic, add unit tests:

```typescript
// Testable logic example:
formatAddress(address: string, chunkSize: number = 4): string {
    return address.match(new RegExp(`.{1,${chunkSize}}`, 'g')).join(' ');
}
```

Test in isolation: `page-objects/__tests__/dashboardPage.spec.ts`

---

## Extraction Checklist

Create a new page object when:

- [ ] 5+ related locators or methods exist
- [ ] Methods reference each other repeatedly
- [ ] Can be reused across multiple test files
- [ ] Has clear responsibility (single concern)
- [ ] Is semantically distinct (DashboardPage ≠ SettingsPage)

**Merge with existing object when**:

- Only 1-2 related actions
- Part of larger workflow (Settings → DebugTab)
- Utility functions with no locators

---

## Fixture Integration

Page objects **live in fixtures**, never imported directly:

```typescript
// ✅ In support/fixtures.ts
import { DashboardPage } from './pageObjects/dashboardPage';

type TestFixtures = {
    dashboardPage: DashboardPage;
};

const test = base.extend<TestFixtures>({
    dashboardPage: async ({ page, device, devicePrompt }, use) => {
        await use(new DashboardPage(page, device, devicePrompt));
    },
});

// ✅ In test file
test('navigate to settings', async ({ dashboardPage, settingsPage }) => {
    await dashboardPage.dashboardMenuButton.click(); // No imports needed
    await settingsPage.coinsTab.click();
});
```

## References

- **Fixtures implementation**: [suite/e2e/support/fixtures.ts](../support/fixtures.ts) — Page object fixture registration
- **@step decorator**: [suite/e2e/support/common.ts](../support/common.ts) — Step annotation implementation
