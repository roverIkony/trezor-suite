import { isDevEnv } from '@suite-common/suite-utils';

// The `https://suite-sync.trezor.io/` MUST have the last `/` in the URL.

const TREZOR_RELAY_URL_DEV = 'https://suite-sync.suite.sldev.cz/evolu/';
const TREZOR_RELAY_URL_PROD = 'https://suite-sync.trezor.io/evolu/';

export const DEFAULT_SUITE_SYNC_RELAY_URL = isDevEnv ? TREZOR_RELAY_URL_DEV : TREZOR_RELAY_URL_PROD;

export const TREZOR_RELAYS = [TREZOR_RELAY_URL_DEV, TREZOR_RELAY_URL_PROD];
