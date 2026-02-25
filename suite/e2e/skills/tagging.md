# Test Tagging and Playwright Project Selection

> **When to use**: When writing new E2E tests or editing old ones to ensure they run on the intended configurations (device models, platforms, execution contexts). Tags are how tests select which projects execute them.
> **Prerequisites**: [./device-fixture.md](device-fixture.md) for device model understanding and basic E2E test structure knowledge.

## Overview

Tests declare which configurations they support via **tags** (e.g., `@T3W1`, `@webOnly`, `@smoke`). The `PlaywrightProjectBuilder` reads your tags and automatically filters tests into the correct projects. No manual config required. Write tags, the builder handles the rest.

```
test.describe('Feature', { tag: ['@T3W1', '@T3T1', '@smoke'] })
    ↓
Builder extracts tags
    ↓
Creates projects: T3W1 (all), T3T1 (only @smoke tests)
```

## Tag Categories

### Device Model Tags (Mandatory for device tests)

- `@T3W1`, `@T3T1`, `@T3B1`, `@T2T1`, `@T1B1` — specific hardware
- `@noDevice` — tests requiring no device (API/settings only)

**Default targeting strategy**: Use `['@T3W1', '@T3T1']` by default unless:

- Feature doesn't work on one model (exclude that model)
- Feature is model-specific (target only that model)

### Platform Tags (Mutually exclusive)

- `@webOnly` — browser environment only; excluded from desktop projects. **Required for tests using `page.route()`** (routing is experimental in Electron and doesn't work reliably on desktop).
- `@desktopOnly` — Electron app only; excluded from web projects. **Required for tests** that interact with native OS features (e.g., file dialogs, notifications).
- (omit both) → runs on all platforms

### Execution Context Tags

- `@smoke` — Without this tag, `T3T1` test will be run only in nightly. So **critical tests** must be paired `@T3T1` with `@smoke`. Without `@T3T1`, this tag has no effect.
- `@nightlyOnly` — runs only in nightly config; excluded from PR. **Required for slow/resource-intensive tests or tests with live currencies**. Combine with single platform (`@webOnly` or `@desktopOnly`) to conserve resources.
- `@specificFirmware` — **required when using `test.use({ firmwareVersion: '2.10' })`**. Excluded from canary FW projects to prevent mismatched firmware runs.
- `@group=manual` — excluded from all automated runs, reserved for manual test definitions

## Example Test Template

```typescript
import { test, expect } from '../../support/fixtures';

// ✅ DEFAULT
test.describe('Feature: User Authentication', { tag: ['@T3W1', '@T3T1'] }, () => {
    test.beforeEach(async ({ onboardingPage }) => {
        await onboardingPage.completeOnboarding();
    });

    test('should unlock with PIN', async ({ page, devicePrompt }) => {
        await test.step('Lock wallet', async () => {
            await page.getByRole('button', { name: 'Lock' }).click();
        });

        await test.step('Unlock with correct PIN', async () => {
            await devicePrompt.waitForPromptAndConfirm();
            await expect(page.getByTestId('dashboard')).toBeVisible();
        });
    });
});

// ✅ WEB-ONLY + Critical: Test using page.route (doesn't work on Electron)
test.describe(
    'Trading: Mock API responses',
    { tag: ['@T3W1', '@T3T1', '@smoke', '@webOnly'] }, // @smoke + @T3T1 = runs in PR on T3T1
    () => {
        test('should handle rate limiting', async ({ page }) => {
            // page.route() only works reliably on web
            await page.route('**/api/quotes', route => route.fulfill({ status: 429 }));
            await expect(page.getByText('Rate limit exceeded')).toBeVisible();
        });
    },
);

// ✅ SPECIFIC FIRMWARE: Test targeting exact firmware version
test.describe(
    'Firmware 2.8.0 bugfix validation',
    { tag: ['@T3W1', '@T3T1', '@specificFirmware'] }, // @specificFirmware required!
    () => {
        test.use({
            firmwareVersion: '2.8.0', // When using specific firmware, add @specificFirmware tag
        });

        test('should handle legacy address format', async ({ walletPage }) => {
            // Test runs only on firmware 2.8.0, skipped on canary projects
        });
    },
);

// ✅ NIGHTLY-ONLY: Slow test with live currency data
test.describe(
    'Trading: Live price fetching',
    { tag: ['@T3W1', '@webOnly', '@nightlyOnly'] }, // Single platform + @nightlyOnly
    () => {
        test('should fetch real BTC prices', async ({ tradingPage }) => {
            // Slow/resource-intensive → nightly only, single platform
            await tradingPage.waitForLivePrices({ timeout: 30_000 });
        });
    },
);

// ✅ MODEL-SPECIFIC: Feature only on T3W1
test.describe('T3W1 Haptic Feedback', { tag: ['@T3W1'] }, () => {
    test('should vibrate on button press', async ({ devicePrompt }) => {
        // Only T3W1 has haptic feedback
    });
});

// ❌ ANTIPATTERN: @smoke without @T3T1 (no effect)
test.describe('Some Feature', { tag: ['@T3W1', '@smoke'] }, () => {
    // Tests are run always on T3W1, @smoke is relevant only for T3T1 projects, so it has no effect here. Avoid this pattern to prevent confusion.
});
```

## Config Files and Tag Application

| Config                                  | Projects                                        | Grep                                    | GrepInvert          | Use Case                          |
| --------------------------------------- | ----------------------------------------------- | --------------------------------------- | ------------------- | --------------------------------- |
| `playwright-web-pr.config.ts`           | T3W1, T3T1 (smoke), T3B1, T2T1, T1B1, no_device | Device tags + `@smoke` where applicable | `@nightlyOnly`      | Run on every PR                   |
| `playwright-web-nightly.config.ts`      | All devices + fw_canary variants                | Device tags, no smoke restriction       | —                   | Daily full run                    |
| `playwright-web-local-canary.config.ts` | All devices, fw_canary only                     | Device tags                             | `@specificFirmware` | Local testing with main/canary FW |
| `playwright-web.config.ts`              | Release projects                                | Device tags                             | —                   | Manual local/release run          |
| `playwright-manual.config.ts`           | Manual-only tests                               | —                                       | —                   | Manual test definition            |

## References

- **Project builder**: [suite/e2e/playwright-config/playwright-project-builder.ts](../playwright-config/playwright-project-builder.ts) — Tag parsing and project filtering logic
- **Project definitions**: [suite/e2e/playwright-config/projectTags.ts](../playwright-config/projectTags.ts) — Tag-to-project mappings
- **Config templates**: [suite/e2e/playwright-config/](../playwright-config/) — All playwright-\*.config.ts files
- **Playwright Test Documentation:** https://playwright.dev/docs/test-cli#run-tests-matching-tags
