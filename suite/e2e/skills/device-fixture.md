# Device Fixture and Emulator Setup

> **When to use**: Use `DeviceFixture` to control emulator behavior in tests: power on/off with state management, apply device setup (mnemonic, PIN, label), simulate user interactions (button presses, text input, word selection), read device display content, verify displayed text, or handle THP pairing flows. Configure via `test.use()` with `model`, `firmwareVersion`, `startEmulator`, `setupEmulator`, and `deviceSetup` options.
> **Prerequisites**: [./fixtures.md](fixtures.md) for fixture architecture and [./page-objects.md](page-objects.md) for page object patterns used with device fixture.

## Overview

`DeviceFixture` (`support/device.ts`) provides a unified interface to control the Trezor emulator. It abstracts device model differences (T3W1, T3T1, T1B1, etc.), firmware versions, display interactions, and THP pairing.

**Key concepts**:

- **Model**: Device variant affecting display coordinates and capabilities
- **Firmware**: Device OS version; canary ends with `-main`
- **THP**: Secure pairing (T3W1 only)—requires 6-digit code exchange

## Configuration

**Interface** (`packages/trezor-user-env-link/src/api.ts`)

**Usage** in test:

```typescript
test.use({
    model: Model.T3W1, // T3W1, T3T1, T1B1, T2T1, T3B1
    firmwareVersion: '2.7.3', // '2.7.3-main' for canary
    startEmulator: true, // Auto-start emulator
    setupEmulator: true, // Auto-apply device setup
    deviceSetup: {
        mnemonic: 'mnemonic_all', // Use key or full mnemonic string
        pin: '1234',
        label: 'Test Wallet',
        passphrase_protection: false,
        needs_backup: false,
    },
});
```

## Core Methods

```typescript
// Power management
await device.powerOn({ wipe: true }); // Fresh start
await device.powerOff();

// Setup
await device.setup({ mnemonic, pin, label, needs_backup, passphrase_protection });
await device.applySettings({ use_passphrase: true });

// User interactions (most common)
await device.pressYes(); // Confirm
await device.pressNo(); // Reject
await device.type('text'); // Type input
await device.selectNumberOfWords(12); // Recovery
await device.tapCenter(); // Tap (T3W1/T3T1)
await device.pressContinue(); // Swipe or tap (model-aware)

// Display verification
const content = await device.getDisplayContent(); // { header, body, actions, footer }
await device.expectToContainOnDisplay('Confirm');

// THP pairing (T3W1 only)
const code = await device.getTHPPairingCode(); // Returns ['1','2','3','4','5','6']
```

## Device Properties

```typescript
device.model; // Model.T3W1, etc.
device.firmwareVersion; // '2.7.3', '1.9.4-main'
device.hasTHP; // true if T3W1
device.hasSecureElement; // true if T3B1, T3T1, T3W1
device.hasCanaryFirmware; // true if version ends with '-main'
```

## Common Patterns

**Pattern 1: Onboarding**

```typescript
test('create wallet', async ({ device, onboardingPage }) => {
    test.use({ model: Model.T3W1, setupEmulator: false });
    await onboardingPage.startCreation();
    await device.selectNumberOfWords(12);
    for (let i = 0; i < 12; i++) await device.pressYes();
});
```

**Pattern 2: Transaction Signing**

```typescript
test('send tx', async ({ device, dashboardPage, devicePrompt }) => {
    test.use({ deviceSetup: { mnemonic: 'test...', pin: '' } });
    await dashboardPage.send();
    await device.expectToContainOnDisplay('Send');
    await device.pressYes();
});
```

**Pattern 3: THP Pairing**

```typescript
test('connect THP', async ({ device, devicePrompt }) => {
    const code = await device.getTHPPairingCode();
    await devicePrompt.enterTHPCode(code);
    await device.pressYes();
});
```

## Debugging

```typescript
// Inspect display
const { header, body, footer, actions } = await device.getDisplayContent();

// Low-level state
const state = await device.getDebugState();

// Debug display as error (useful in test debugging)
await device.debugThrowJSONFromDisplay();
```

## Best Practices

2. Verify display before action: `await device.expectToContainOnDisplay()` before `pressYes()`
3. Use display waits instead of hardcoded timeouts
4. Check `device.hasTHP` before THP-only methods

## Related

- **TrezorUserEnvLink API**: `packages/trezor-user-env-link/src/api.ts`
- **Device Models**: `packages/trezor-user-env-link/src/types.ts`
- Page objects: `DevicePrompt`, `OnboardingPage`, `TrezorInput``
