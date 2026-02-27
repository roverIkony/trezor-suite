import { Dispatch } from '@reduxjs/toolkit';

import {
    ensureDeviceHasQuotaThunk,
    ensureOwnerHasAllocatedQuotaThunk,
} from '@suite-common/suite-sync-quota-manager';
import { SuiteSyncOwner } from '@suite-common/suite-sync-storage';
import {
    QuotaManagerCommunicationFailedErrType,
    WriteModeRequiredForAllocationErrType,
} from '@suite-common/suite-sync-types';
import { DelegatedIdentityKey } from '@suite-common/suite-types';
import { isTrezorDeviceWithState, parseDeviceStaticSessionId } from '@suite-common/wallet-utils';
import { StaticSessionId } from '@trezor/connect';
import { Result, err, ok } from '@trezor/type-utils';
import { isNotNull, isNotNullOrUndefined } from '@trezor/utils';

import { GetDeviceForStaticSessionIdDep } from '../getDeviceForStaticSessionId';
import { GetDeviceHasAllowance } from '../getDeviceHasAllowance';
import { TREZOR_RELAYS } from '../relay/relayUrl';

export type EnsureQuotaDeps = {
    dispatch: Dispatch;
    hasAllowance: GetDeviceHasAllowance;
    defaultRelayUrl: string;
    getRelayUrl: () => string;
} & GetDeviceForStaticSessionIdDep;

export type EnsureQuotaParams = {
    deviceStaticSessionId: StaticSessionId;
    delegatedKey: DelegatedIdentityKey;
    owner: SuiteSyncOwner;
    isWriteMode: boolean;
};

export type EnsureQuota = (
    params: EnsureQuotaParams,
) => Promise<
    Result<void, WriteModeRequiredForAllocationErrType | QuotaManagerCommunicationFailedErrType>
>;

export type EnsureQuotaDep = {
    ensureQuota: EnsureQuota;
};

export const createEnsureQuota =
    (deps: EnsureQuotaDeps): EnsureQuota =>
    async ({ deviceStaticSessionId, delegatedKey, owner, isWriteMode }) => {
        const { walletDescriptor } = parseDeviceStaticSessionId(deviceStaticSessionId);

        const device = deps.getDeviceForStaticSessionId(deviceStaticSessionId);

        if (device === null || !isNotNullOrUndefined(device.id)) {
            return ok();
        }

        // We only want to use QM for our own relay servers. In case custom URL has been set, QM is ignored.
        const isQuotaManagerEnabled = TREZOR_RELAYS.includes(deps.getRelayUrl());

        if (
            deps.hasAllowance({ walletDescriptor, deviceId: device.id }) ||
            !isQuotaManagerEnabled
        ) {
            return ok();
        }

        if (isNotNull(device) && isTrezorDeviceWithState(device)) {
            await deps.dispatch(
                ensureDeviceHasQuotaThunk({
                    device,
                    delegatedKey,
                }),
            );
        }

        const allocatedQuota = await deps.dispatch(
            ensureOwnerHasAllocatedQuotaThunk({
                walletDescriptor,
                ownerId: owner.ownerId,
                delegatedKey,
                isWriteMode,
            }),
        );

        if (!allocatedQuota.success) {
            return err({ type: 'QuotaManagerCommunicationFailed' });
        }

        return ok();
    };
