import { useCallback } from 'react';
import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';

import {
    ExperimentalFeedbackRootState,
    selectPendingFeedbackFeature,
} from '@suite-common/feedback';
import { selectShouldDisplayOutOfQuotaAlert } from '@suite-common/suite-sync-quota-manager';
import { ExperimentalFeaturesFeedbackAlert } from '@suite-native/experimental-features';
import {
    HomeStackParamList,
    HomeStackRoutes,
    RootStackParamList,
    RootStackRoutes,
    StackToStackCompositeNavigationProps,
} from '@suite-native/navigation';
import { ExperimentalFeature } from '@suite-native/settings';

import { SuiteSyncKeysAlert } from './SuiteSyncKeysAlert';
import {
    selectShouldDisplaySuiteSyncAlert,
    selectShouldDisplaySuiteSyncFirmwareUpdateAlert,
    selectShouldDisplayUpgradeFirmwareAlert,
} from '../homescreenSelectors';
import { FirmwareUpdateAlert } from './FirmwareUpdateAlert';
import { OutOfQuotaAlert } from './OutOfQuotaAlert';
import { SuiteSyncFirmwareUpdateAlert } from './SuiteSyncFirmwareUpdateAlert';

type NavigationProp = StackToStackCompositeNavigationProps<
    HomeStackParamList,
    HomeStackRoutes.Home,
    RootStackParamList
>;

export const HomescreenAlerts = () => {
    const navigation = useNavigation<NavigationProp>();

    const shouldDisplayOutOfQuotaAlert = useSelector(selectShouldDisplayOutOfQuotaAlert);
    const shouldDisplaySuiteSyncAlert = useSelector(selectShouldDisplaySuiteSyncAlert);
    const shouldDisplaySuiteSyncFirmwareUpdateAlert = useSelector(
        selectShouldDisplaySuiteSyncFirmwareUpdateAlert,
    );
    const shouldDisplayFirmwareUpdateAlert = useSelector(selectShouldDisplayUpgradeFirmwareAlert);

    const pendingFeature = useSelector(
        (state: ExperimentalFeedbackRootState<ExperimentalFeature>) =>
            selectPendingFeedbackFeature(state),
    );

    const handleRate = useCallback(() => {
        if (!pendingFeature) return;
        navigation.navigate(RootStackRoutes.ExperimentalFeedbackModal, {
            feature: pendingFeature,
        });
    }, [navigation, pendingFeature]);

    if (shouldDisplaySuiteSyncAlert) {
        return <SuiteSyncKeysAlert />;
    }

    if (shouldDisplaySuiteSyncFirmwareUpdateAlert) {
        return <SuiteSyncFirmwareUpdateAlert />;
    }

    if (shouldDisplayFirmwareUpdateAlert) {
        return <FirmwareUpdateAlert />;
    }

    if (shouldDisplayOutOfQuotaAlert) {
        return <OutOfQuotaAlert />;
    }

    if (pendingFeature) {
        return (
            <ExperimentalFeaturesFeedbackAlert
                pendingFeature={pendingFeature}
                onRate={handleRate}
            />
        );
    }

    return null;
};
