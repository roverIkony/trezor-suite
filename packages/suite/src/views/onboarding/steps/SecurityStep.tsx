import { useCallback, useState } from 'react';

import { Translation } from '@suite/intl';
import { selectSelectedDevice } from '@suite-common/wallet-core';
import { exhaustive } from '@trezor/type-utils';

import { resetDevice } from 'src/actions/settings/deviceSettingsActions';
import { goto } from 'src/actions/suite/routerActions';
import { BackupSeedCards } from 'src/components/backup';
import { OnboardingCard } from 'src/components/onboarding/OnboardingCard/OnboardingCard';
import { useDevice, useDispatch, useOnboarding, useSelector } from 'src/hooks/suite';
import { canContinue } from 'src/utils/backup';

type SecurityStepStatus = 'initial' | 'in-progress' | 'finished';

export const SecurityStep = () => {
    const [status, setStatus] = useState<SecurityStepStatus>('initial');
    const { goToNextStep, goToPreviousStep, updateAnalytics, backupType } = useOnboarding();
    const { isLocked } = useDevice();
    const device = useSelector(selectSelectedDevice);
    const dispatch = useDispatch();
    const backup = useSelector(state => state.backup);
    const isDeviceLocked = isLocked();

    const getResetDeviceParams = useCallback(() => {
        switch (backupType) {
            case 'shamir-single':
            case 'shamir-advanced':
                return { backup_type: 1 as const, skip_backup: false };
            case '12-words':
                return { backup_type: 0 as const, strength: 128, skip_backup: false };
            case '24-words':
                return { backup_type: 0 as const, strength: 256, skip_backup: false };
        }
    }, [backupType]);

    const handleStart = useCallback(async () => {
        updateAnalytics({ backup: 'create' });
        setStatus('in-progress');

        const result = await dispatch(resetDevice(getResetDeviceParams()));

        if (result?.success) {
            setStatus('finished');
        } else {
            dispatch(goto('suite-index'));
        }
    }, [dispatch, getResetDeviceParams, updateAnalytics]);

    const getContent = () => {
        switch (status) {
            case 'initial':
                return (
                    <OnboardingCard
                        iconName="trezorBackup"
                        heading={<Translation id="TR_CREATE_BACKUP" />}
                        description={<Translation id="TR_ONBOARDING_BACKUP_SUBHEADING" />}
                        innerActions={
                            <OnboardingCard.Button
                                data-testid="@onboarding/create-backup-button"
                                onClick={handleStart}
                                isDisabled={!canContinue(backup.userConfirmed, isDeviceLocked)}
                            >
                                <Translation id="TR_START_BACKUP" />
                            </OnboardingCard.Button>
                        }
                        outerActions={
                            <OnboardingCard.SecondaryButton onClick={() => goToPreviousStep()}>
                                <Translation id="TR_BACK" />
                            </OnboardingCard.SecondaryButton>
                        }
                    >
                        <BackupSeedCards />
                    </OnboardingCard>
                );
            case 'in-progress':
                return (
                    <OnboardingCard
                        iconName="trezorBackup"
                        heading={<Translation id="TR_CREATE_BACKUP" />}
                        description={<Translation id="TR_ONBOARDING_TREZOR_WILL_DISPLAY_BACKUP" />}
                        device={device}
                        isConfirmedOnDevice
                        isActionAbortable
                    />
                );
            case 'finished':
                return (
                    <OnboardingCard
                        iconName="check"
                        heading={<Translation id="TR_BACKUP_CREATED" />}
                        description={<Translation id="TR_BACKUP_FINISHED_TEXT" />}
                        innerActions={
                            <OnboardingCard.Button
                                data-testid="@onboarding/continue-button"
                                onClick={() => goToNextStep()}
                            >
                                <Translation id="TR_BACKUP_FINISHED_BUTTON" />
                            </OnboardingCard.Button>
                        }
                    />
                );
            default:
                return exhaustive(status);
        }
    };

    return getContent();
};
