import { isDeviceKnown } from '@suite-common/suite-utils';
import type { Device } from '@trezor/connect';

/**
 * Get firmware revision check error, or null if check was successful / skipped.
 */
export const hasDeviceFirmwareRevisionCheckError = (device?: Device) => {
    if (!isDeviceKnown(device) || !device.authenticityChecks) return null;
    const checkResult = device.authenticityChecks.firmwareRevision;

    // null means not performed, then don't consider it failed
    if (!checkResult || checkResult.success) return null;

    return checkResult.error;
};

/**
 * Get firmware hash check error, or null if check was successful / skipped.
 */
export const hasDeviceFirmwareHashCheckError = (device?: Device) => {
    if (!isDeviceKnown(device) || !device.authenticityChecks) return null;
    const checkResult = device.authenticityChecks.firmwareHash;

    // null means not performed, then don't consider it failed
    if (!checkResult || checkResult.success) return null;

    return checkResult.error;
};
