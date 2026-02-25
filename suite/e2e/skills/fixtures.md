# Fixtures in Trezor Suite E2E Tests

> **When to use**: Whenever tests need shared setup, teardown, reusable resources, or configurable context. Fixtures are Playwright's killer feature — prefer them over hooks in every situation where both could work.
> **Prerequisites**: [./locators.md](locators.md) for locator strategies and Understanding of Playwright test framework basics.

## Fixture Architecture in Suite/E2E

```
currentsTest (base from Currents integration)
    ↓ extends
suiteBaseTest (core environment: device, trezorUserEnv, page, electronConf)
    ↓ extends
test (full suite: page objects, mocks, analytics, paginated controls)
    ↓
tests/*.test.ts (declare needed fixtures in test signature)
```

### Pattern 1: Base Suite Fixture (`suiteBaseFixture.ts`)

**Purpose**: Set up environment (desktop/web), device, page, TrezorUserEnv.

**Key features**:

- Option fixtures for configuration: `target` (Web/Desktop), `model`, `firmwareVersion`
- Device setup with emulator: `startEmulator`, `setupEmulator`, `deviceSetup`
- Page initialization via `webSetup()` or `electronSetup()`
- Page enhancement applied automatically

### Pattern 2: Page Object Fixtures

**Purpose**: Wrap page instance with domain-specific helper methods.

**Declaration** (in `fixtures.ts`):

```typescript
type TestFixtures = {
    dashboardPage: DashboardPage;
    settingsPage: SettingsPage;
    walletPage: WalletPage;
    onboardingPage: OnboardingPage;
    devicePrompt: DevicePrompt;
    tradingPage: TradingPage;
    metadataPage: MetadataPage;
    // ... more page objects
};

const test = base.extend<TestFixtures>({
    dashboardPage: async ({ page, device, devicePrompt }, use) => {
        await use(new DashboardPage(page, device, devicePrompt));
    },
    devicePrompt: async ({ page, device }, use) => {
        await use(new DevicePrompt(page, device));
    },
    metadataMock: async ({ page }, use) => {
        const metadataMock = new MetadataMock(page);
        await metadataMock.start();
        await use(metadataMock);
        await metadataMock.stop();
    },
});
```

**Key points**:

- Each fixture creates a new instance per test
- Dependencies flow through fixture arguments: `dashboardPage` depends on `page`, `device`, `devicePrompt`
- Playwright resolves dependency graph automatically
- No explicit teardown needed unless page object holds resources
- Concisely handled setup and teardown logic

### Pattern 3: Page Enhancement (`enhancePage.ts`)

**Purpose**: Inject Redux methods and common locators into page object.

**Applied automatically** to `page` in `suiteBaseTest`:

```typescript
enhancePage(suite.window); // or enhancePage(page);
```

**Adds to Page interface**:

```typescript
declare module '@playwright/test' {
    interface Page {
        // Locators
        modal: Locator;
        modalHeader: Locator;
        modalCloseButton: Locator;

        // Methods
        discoveryShouldFinish(): Promise<void>;
        ensureStoreOnDesktop(): Promise<void>;
        expectReduxObjectToEqual(path, value, options?): Promise<void>;
        getReduxObject(path?): Promise<any>;
        runWithReduxDump(action, options?): Promise<void>;
        selectDropdownOptionWithRetry(dropdown, option): Promise<void>;
    }
}
```

**Redux access requires** `window.Playwright = true` (set in `webSetup()`).

## How Fixtures Compose

```typescript
// test signature declares dependencies
test('example', async ({ dashboardPage, devicePrompt, walletPage, device }) => {
    // All fixtures ready; Playwright resolved:
    // 1. currentsTest created (Currents integration)
    // 2. suiteBaseTest extended it (device, page, trezorUserEnv)
    // 3. Full test extended it (dashboardPage, devicePrompt, walletPage)
    // 4. page was enhanced with Redux methods
    // 5. page object instances created with dependencies
    await dashboardPage.openDeviceSwitcher();
});
```

**Dependency resolution order**:

- Base fixtures first (`device`, `page`)
- Page object fixtures depend on base fixtures
- Teardown runs in reverse order

## Decision Guide for New Fixtures

```
I need a new fixture in suite/e2e.

├── Is it a domain-specific page wrapper (Dashboard, Settings, Trading)?
│   └── YES → Add to TestFixtures in fixtures.ts
│       └── Depends on: page, device, other page objects
│       └── Scope: test (default)
│
├── Is it an expensive resource safe to share across all tests?
│   └── YES → Add to WorkerFixtures
│       └── Scope: worker
│       └── Cannot depend on page/context
│
├── Is it core environment setup (emulator, device, page)?
│   └── YES → Modify suiteBaseFixture.ts
│       └── Option fixtures for configuration
│       └── Auto fixtures for auto-run behavior
│
└── Is it adding methods to page object?
    └── YES → Modify enhancePage.ts
        └── Use module augmentation (declare module '@playwright/test')
        └── Applied automatically to all pages
        └── Note: Any additions should be considered carefully for not polluting the global Page interface
```

## Common Fixture Patterns

### Pattern: Page Object with Dependency

```typescript
// Fixture depending on other fixtures
onboardingPage: async ({ page, device, devicePrompt, analyticsSection, settingsPage }, use) => {
    await use(new OnboardingPage(page, device, devicePrompt, analyticsSection, settingsPage));
},

// Test using fixture
test('complete onboarding', async ({ onboardingPage, walletPage }) => {
    await onboardingPage.completeOnboarding();
    await expect(walletPage.balanceOfAccount(...)).toBeVisible();
});
```

### Pattern: Mock with Teardown

```typescript
metadataMock: (async ({ page }, use) => {
    const mock = new MetadataMock(page);
    await use(mock);
    await mock.stop(); // Cleanup guaranteed
},
    // Test
    test('metadata sync', async ({ metadataMock, walletPage }) => {
        await metadataMock.mockUserData();
        // ... assertions
    }));
```

### Pattern: Configuration via deviceSetup

```typescript
// Configure per test
test.use({ deviceSetup: { mnemonic: 'mnemonic_all' } });

// suiteBaseTest will use this for device initialization
const device = await setupDevice(deviceSetup, ...);
```

## Anti-Patterns to Avoid

### ❌ Anti-Pattern 1: Fixture Without Teardown for Resources

```typescript
// BAD: Creates mock, never stops it
tradingMock: async ({ page }, use) => {
    const mock = new TradingMock(page);
    await use(mock);
    // Missing: await mock.stop();
},
```

### ❌ Anti-Pattern 2: Not Declaring Fixture in Test Signature

```typescript
// BAD: Fixture created but test doesn't use it
test('example', async ({ page }) => {
    // dashboardPage is never requested, fixture doesn't run
    const dash = new DashboardPage(page, ...);  // Manual creation is wrong
});

Exception: Test needs to initialize page object manually for some reason (second tab, manual start).
```

### ❌ Anti-Pattern 3: Worker Fixture Depending on Page

```typescript
// BAD: Worker fixture cannot access page
wcSignClient: [
    async ({ page }, use) => {  // ❌ page is test-scoped
        const client = new WalletConnectSignClient();
        await client.init();
        await use(client);
    },
    { scope: 'worker' },
],
```

## Testing with Fixtures

Tests import from `suite/e2e/support/fixtures`:

```typescript
import { test, expect } from '../../support/fixtures';

test.use({ deviceSetup: { mnemonic: 'mnemonic_all' } });

test('wallet discovery', async ({ dashboardPage, walletPage, device }) => {
    await dashboardPage.openDeviceSwitcher();
    await dashboardPage.addStandardWallet();
    await expect(walletPage.balanceOfAccount({ symbol: 'btc', atIndex: 0 })).toBeVisible();
});
```

All fixtures are resolved before test runs. Playwright guarantees setup and teardown execution.

## References

- **Implementation**: [suite/e2e/support/fixtures.ts](../support/fixtures.ts) — Main fixtures declaration
- **Base fixture**: [suite/e2e/support/testExtends/suiteBaseFixture.ts](../support/testExtends/suiteBaseFixture.ts) — Device, page, TrezorUserEnv setup
- **Page enhancement**: [suite/e2e/support/testExtends/enhancePage.ts](../support/testExtends/enhancePage.ts) — Redux methods, locators
- **Playwright Fixtures Guide:** https://playwright.dev/docs/test-fixtures
