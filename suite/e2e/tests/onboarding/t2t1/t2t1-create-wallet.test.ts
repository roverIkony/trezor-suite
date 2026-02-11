import { expect, test } from '../../../support/fixtures';

test.describe('Onboarding - create wallet', { tag: ['@T2T1'] }, () => {
    test.use({
        setupEmulator: false,
    });

    test.beforeEach(async ({ onboardingPage }) => {
        await onboardingPage.disableNecessaryFirmwareChecks();
    });

    test('Success (Shamir single-share backup)', async ({
        device,
        analyticsSection,
        onboardingPage,
        devicePrompt,
    }) => {
        await analyticsSection.passThroughAnalytics();
        await onboardingPage.firmware.continueThroughFirmware();

        // Select backup type (no device interaction yet, just navigates to SecurityStep)
        await onboardingPage.createWalletButton.click();
        await onboardingPage.selectSeedType('shamir-single');

        // SecurityStep: check backup seed cards, create wallet + backup on device, continue
        await onboardingPage.backup.passThroughShamirBackup(1, 1);

        await onboardingPage.pin.setPinButton.click();
        await devicePrompt.confirmOnDevicePromptIsShown();

        await device.pressYes();
        await device.type('12');
        await device.type('12');
        await devicePrompt.confirmOnDevicePromptIsShown();
        await device.pressYes();
        await expect(onboardingPage.completeOnboardingButton).toBeVisible();
    });
});
