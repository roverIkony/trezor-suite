# Await & Retry Strategy

> **When to use**: Every time you wonder why a test is flaky due to timing.
> **Prerequisites**: [./locators.md](locators.md) for locator strategies used in examples.

## Core Patterns (3 Essentials)

### 1. Expect-Based Retry (Full Operation Retry)

**When**: UI operation fails intermittently (dropdown selection, navigation).  
**How**: Wrap logic in `expect().toPass()` - retries entire block with exponential backoff.

```typescript
await expect(async () => {
    await dropdown.scrollIntoViewIfNeeded();
    if (!(await option.isVisible())) await dropdown.click();
    await expect(option).toBeVisible();
    await option.click();
}).toPass({ timeout: 10_000 });
```

### 2. Poll-Based Retry (Value Polling)

**When**: Waiting for a value/count to change (analytics requests, state changes).  
**How**: Poll a specific function until condition met.

```typescript
await expect
    .poll(() => this.requests.length, `Need ${expectedCount} requests, have ${current}`)
    .toBeGreaterThanOrEqual(expectedCount);
```

### 3. Redux State Waits

**When**: Activity completes in background with no UI indicator—cannot use expect polling.  
**How**: Await specific properties in the Redux state.

```typescript
const isFiatRateLoadingFlag = `wallet.fiat.current.${networkSymbolOrTokenId}-${fiatCurrencyCode}.isLoading`;
await this.page.expectReduxObjectToEqual(isFiatRateLoadingFlag, false);
await button.click();
```

---

## Device Interaction (Critical)

### Device Prompts

**Always**: Check visibility **before** device action.

```typescript
// Regular confirmation
await devicePrompt.confirmOnDevicePromptIsShown();
await device.pressYes();

// Multi-step transaction - verify final completion
await devicePrompt.waitForFinalPromptAndConfirm();
// Checks: prompt shown → action pressed → "Confirmed" state
```

---

## Network Waits (Race Condition Prevention)

**Golden Rule**: Create promise **before** triggering action.

```typescript
// ❌ WRONG - Request fires between lines
await page.waitForRequest(...);
await someAction();

// ✅ CORRECT
const requestPromise = page.waitForRequest(...);
await someAction();
const request = await requestPromise;
```

---

## Redux State Waits (Race Condition Prevention)

**Pattern**: Poll Redux state before actions that have race conditions in automation (but not impacting users).

```typescript
// Wait for specific Redux path to become non-empty
await page.expectReduxObjectNotToBeEmpty('wallet.accounts', { timeout: 10_000 });
await page.expectReduxObjectToEqual('device.mode', 'normal', { timeout: 5_000 });

// Search Redux subtree for nested value
await page.expectReduxSubtreeToContain('wallet', 'accounts.0.id', expectedAccountId);
```

**Identify Property to Wait For**: Use `runWithReduxDump()` to snapshot state before/after action.

```typescript
// Runs action, writes before/after Redux dumps, then fails test
await page.runWithReduxDump(
    async () => {
        await someAction();
        await page.waitForTimeout(1000); // waiting for the redux change
    },
    { slice: 'wallet', filePrefix: 'swap_action' },
);
await someButton.click(); // action that has race condition
// Outputs: swap_action_before_*.json, swap_action_after_*.json
// Diff files to find which property changed, then wait for it above
```

**When to Use**: Before resorting to `waitForTimeout()`. Replaces delays with deterministic state checks.

---

## Anti-Patterns

### ❌ Arbitrary Delays

```typescript
await page.waitForTimeout(5000); // DON'T do this
```

**Exception LAST RESORT**: Only with explanation comment for animation sync.

```typescript
await page.waitForTimeout(500); // Wait for walletSwitcher animation
```
