import {
    fromLegacyMetadataToSearchAccountLabels,
    selectLabelingDataForAccount,
} from '@suite/metadata';
import { createWeakMapSelector } from '@suite-common/redux-utils';
import {
    fromSuiteSyncToSearchAccountLabels,
    selectAllLabelsForAccount,
    selectIsSuiteSyncEnabled,
} from '@suite-common/suite-sync';
import { Account } from '@suite-common/wallet-types';
import { parseDeviceStaticSessionId } from '@suite-common/wallet-utils';

import { AppState } from 'src/types/suite';

const createMemoizedSelector = createWeakMapSelector.withTypes<AppState>();

export const selectAccountLabelsForSearch = createMemoizedSelector(
    [(state: AppState) => state, (_state: AppState, account: Account) => account],
    (state, account) => {
        const isSuiteSyncEnabled = selectIsSuiteSyncEnabled(state);

        if (isSuiteSyncEnabled) {
            const { walletDescriptor } = parseDeviceStaticSessionId(account.key);
            const allLabels = selectAllLabelsForAccount(state, {
                walletDescriptor,
                accountDescriptor: account.descriptor,
                networkSymbol: account.symbol,
            });

            return fromSuiteSyncToSearchAccountLabels(allLabels);
        }

        const accountMetadata = selectLabelingDataForAccount(state, account.key);

        return fromLegacyMetadataToSearchAccountLabels(accountMetadata);
    },
);
