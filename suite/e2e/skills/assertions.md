# Assertions Strategy - AI Instructions

> **When to use**: Every time you write an `expect()` call, wait for a condition.
> **Prerequisites**: [./locators.md](locators.md) for locator strategies used in examples.

## Core Rules

MUST: Use `expect` from custom matchers (`testExtends/customMatchers.ts`)
MUST: Use Playwrights `Web-First Assertions` according to documentation
MUST_NOT: Compare against untranslated strings (use translation key validation)

---

## String Validation Hierarchy

Apply in this order:

1. **Translations** (references from translation definitions in `suite/intl/src/messages.ts`)

    ```typescript
    await expect(header).toHaveTranslation('TR_SEND_TITLE');
    ```

2. **toHaveText** (exact text match)

    ```typescript
    await expect(amount).toHaveText('1,234.56');
    ```

3. **Narrower locator or `toContainText`** (if element has other content)

    ```typescript
    // ✅ Request narrower testid from product
    await expect(card.getByTestId('@dashboard/asset/price')).toHaveText('$45,000');

    // ⚠️ Last resort if narrower locator unavailable, inform developer and discuss it
    await expect(card).toContainText('$45,000');
    ```

---

## Playwright Implicit Assertions & Auto-Waiting

**IMPORTANT:** Playwright performs actionability checks & auto-retrying assertions automatically.

**DO NOT duplicate these checks.** For `.click()`, Playwright ensures:

- Element resolves to exactly one element
- Element is Visible
- Element is Stable (not animating)
- Element Receives Events (not obscured)
- Element is Enabled

For assertions, Playwright auto-retries until condition matches or timeout reached.

**Redundant code (❌ WRONG):**

```typescript
// ❌ WRONG: Manual wait before action, testing if enabled
await page.waitForTimeout(500);
await expect(button).toBeEnabled();
await button.click();
```

## Basic Playwright Matchers

Reference list—trust implicit waiting:

- `.toBeVisible()` / `.toBeHidden()` – Auto-waits for visibility state
- `.toBeEnabled()` / `.toBeDisabled()` – Auto-waits for enabled state
- `.toHaveText(value)` / `.toContainText(substring)` – Auto-waits for text match
- `.toHaveValue(value)` (inputs only) – Auto-waits for value match
- `.toHaveAttribute(name, value)` – Auto-waits for attribute match

Example:

```typescript
await expect(button).toBeVisible({ timeout: 10_000 });
```

---

## Custom Matchers

### Translation Assertions

```typescript
// Exact translation match (no parameters)
await expect(header).toHaveTranslation('TR_SEND_TITLE');

// With value replacements
await expect(feeWarning).toHaveTranslation('TR_FEE_WARNING', {
    values: { amount: '0.0005', symbol: 'BTC' },
});

// Example: If TR_FEE_WARNING translates to "Fee: {amount} {symbol} is high"
// Result: "Fee: 0.0005 BTC is high"

// For input value elements
await expect(placeholder).toHaveTranslation('TR_PLACEHOLDER', { isValueElement: true });

// Partial translation match (element contains other content)
await expect(detail).toContainTranslation('TR_EXCHANGE_SENDING', {
    values: { exchange: 'Changelly' },
});
```

---

### Device Display Validation

Use when `devicePrompt` is active in test flow (inside device confirmation step).

```typescript
// Verify emulator screen content
await expect(device).toShowOnDisplay({
    T3W1: {
        header: { title: 'Confirm transaction' },
        body: ['Send 0.5 BTC', 'To address...'],
        actions: { right_button: 'Confirm' },
    },
    T3T1: { body: ['Send 0.5 BTC'], footer: 'Tap to continue' },
});

// Specialized for receive address (handles formatting: fourTetragrams | evmTetragrams | fullLine)
await expect(device).toShowReceiveAddress('bc1qpyfvfvm52zx7gek86ajj5pkkne3h385ada8r2y');
```

---

## Test Pattern Examples

**Write assertions in tests for clarity, following the validation hierarchy:**

```typescript
test('Buy Bitcoin quote', async ({ tradingPage, page }) => {
    await tradingPage.fillBuyForm({ amount: '1000', fiat: 'CZK' });

    await expect(tradingPage.quotes.bestOfferHeading).toHaveTranslation('TR_EXCHANGE_OFFERS');
    await expect(tradingPage.quotes.bestOfferAmount).toHaveText('0.025 BTC');
    await expect(tradingPage.quotes.provider).toHaveText('Changelly');
    await expect(tradingPage.confirmButton).toBeEnabled();
});
```

---

## Anti-Patterns

❌ Hardcoded strings without translation:

```typescript
await expect(header).toHaveText('Send Bitcoin');
```

❌ Hardcoded timeouts:

```typescript
await page.waitForTimeout(2000);
```

❌ Using `toContainText` when narrower locator exists:

```typescript
await expect(card).toContainText('0.5 BTC'); // might match other text
```

❌ one-liner that hides test intent

```typescript
async verifyAmount(value: string) {
    await expect(this.amount).toHaveText(value);
}
```

---

## References

- Custom matchers: [suite/e2e/support/testExtends/customMatchers.ts](../support/testExtends/customMatchers.ts)
- Translations: [suite/intl/src/messages.ts](../../intl/src/messages.ts)
- Locators strategy: [locators.md](locators.md)
- **Playwright Web-First Assertions:** https://playwright.dev/docs/test-assertions
- **Playwright Auto-Waiting:** https://playwright.dev/docs/actionability
