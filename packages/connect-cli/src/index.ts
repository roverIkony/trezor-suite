import fs from 'fs';
import path from 'path';

import TrezorConnect, { Device, ThpPairingMethod, UiRequestThpPairing } from '@trezor/connect';

import { HELP, args } from './args';
import { stdioManager } from './stdio';
import {
    debugLinkDecision,
    debugLinkState,
    getTransport,
    initDebugLink,
    isDebugLinkInteraction,
} from './transport';

/* eslint-disable no-console */

const waitForStdio = stdioManager();

const waitForPairingTag = async (uiEvent: UiRequestThpPairing) => {
    const { selectedMethod } = uiEvent.payload;
    if (!isDebugLinkInteraction('pairing')) {
        const resp = await waitForStdio('Enter pairing code or type [C] for Cancel:').promise;
        if (resp === 'c') {
            return;
        }

        return resp;
    } else {
        const state = await debugLinkState(uiEvent.payload);
        if (!state?.success) {
            throw new Error('DebugLinkState missing: ' + state.error);
        }
        const { payload } = state;
        if (payload.type !== 'DebugLinkPairingInfo') {
            throw new Error(
                'DebugLinkState missing, received ' + state.payload.type,
                // state.payload.message,
            );
        }
        const { code_entry_code, code_qr_code, nfc_secret_trezor } = payload.message;
        if (selectedMethod === ThpPairingMethod.CodeEntry && code_entry_code) {
            return Number(code_entry_code).toString().padStart(6, '0');
        }
        if (selectedMethod === ThpPairingMethod.QrCode && code_qr_code) {
            // NOTE: qrcode throws from firmware: Pairing tag cancelled (Failure) ?
            return code_qr_code;
        }
        if (selectedMethod === ThpPairingMethod.NFC && nfc_secret_trezor) {
            return nfc_secret_trezor;
        }

        return 'unknown-tag';
    }
};

const cliStatePath = path.join(__dirname, 'thp-state.dat');
const readCliState = (): { credentials: NonNullable<Device['thp']>['credentials'] } => {
    try {
        return JSON.parse(fs.readFileSync(cliStatePath, 'utf8'));
    } catch {
        return { credentials: [] };
    }
};

const writeCliState = (data: any) => {
    fs.writeFileSync(cliStatePath, JSON.stringify(data, null, 2), 'utf8');
};

const getThpCredentials = () => {
    const data = readCliState();
    if (args.credentials) {
        return data.credentials.filter(c => !c.autoconnect);
    }
    if (args.autoconnect) {
        return data.credentials;
    }

    return [];
};

const getFeatures = (device: Device) =>
    TrezorConnect.getFeatures({
        device,
    });

const fwUpdate = (device: Device) =>
    TrezorConnect.firmwareUpdate({
        device,
        baseUrl: path.resolve(__dirname, '../connect-data/files'),
    });

const signTx = async (device: Device) => {
    await TrezorConnect.blockchainSetCustomBackend({
        coin: 'testnet',
        blockchainLink: {
            type: 'blockbook',
            url: ['https://tbtc1.trezor.io/'],
        },
    });

    const inputs = [];
    for (let i = 0; i < 10; i++) {
        inputs.push({
            address_n: `m/44'/1'/1'/0/${i}`,
            prev_hash: '3019487f064329247daad245aed7a75349d09c14b1d24f170947690e030f5b20',
            prev_index: i,
            amount: 14598,
        });
    }

    const outputs = [];
    for (let i = 0; i < 4; i++) {
        const output = {
            address: 'momtnzR3XqXgDSsFmd8gkGxUiHZLde3RmA',
            amount: 1129,
            script_type: 'PAYTOADDRESS',
        };

        outputs.push(output);
    }

    const signTxStart = Date.now();
    let br1 = 0;
    let br2 = 0;
    TrezorConnect.on('ui-button', event => {
        if (event.code === 'ButtonRequest_SignTx') {
            br2 = Date.now();
        }
        if (event.code === 'ButtonRequest_ConfirmOutput') {
            br1 = Date.now();
        }
    });

    return TrezorConnect.signTransaction({
        device,
        coin: 'Testnet',
        // serialize: false,
        // inputs: inputsTr,
        inputs,
        outputs: [
            {
                address: 'mnY26FLTzfC94mDoUcyDJh1GVE3LuAUMbs',
                // amount: 3 * 1129 - 1129,
                amount: inputs.length * 14_598 - 60_000,
            },
            // ...outputs,
        ],
    }).then(response => {
        console.warn('Signed----');
        console.warn('Time from start:', Date.now() - signTxStart);
        console.warn('Time from output confirm:', Date.now() - br1);
        console.warn('Time from hold to sign:', Date.now() - br2);

        return response;
    });
};

const changeLang = (device: Device) => {
    console.warn('change');

    return TrezorConnect.changeLanguage({
        device,
        language: 'de',
    });
};

const runTestCase = async (device: Device) => {
    const { method } = args;
    if (method === 'none') {
        console.log('Missing method. Exiting');
        process.exit(1);
    }

    // device is ready, start workflow
    let result;
    if (method === 'fw-update') {
        result = await fwUpdate(device);
    } else if (method === 'get-credentials') {
        result = await TrezorConnect.thpGetCredentials({ device });
    } else if (method === 'sign-tx') {
        result = await signTx(device);
    } else if (method === 'change-lang') {
        result = await changeLang(device);
    } else if (method === 'homescreen') {
        const buff = fs.readFileSync(
            // '../trezor-firmware/tests/device_tests/test_bg_eckhart.jpg',
            path.resolve(
                __dirname,
                // bad format '../../suite-data/files/images/homescreens/COLOR_520x380/original_t3w1.jpg',
                '../../suite-data/files/images/homescreens/COLOR_520x380/pizza-slices.jpg',
            ),
        );

        result = await TrezorConnect.applySettings({
            device,
            homescreen: buff.toString('hex'),
            // display_rotation: 'West',
        });
    } else {
        result = await TrezorConnect.getAddress({
            device,
            path: "m/44'/0'/0'/0/0",
        });
    }

    console.warn(result);
    process.exit(1);
};

const run = async () => {
    if (args.help || args.h) {
        console.log(HELP);

        return;
    }

    let testIsRunning = false;

    console.log('Running @trezor/connect CLI with args', args);

    TrezorConnect.on('DEVICE_EVENT', async event => {
        if (event.type === 'device-connect_unacquired' || event.type === 'device-connect') {
            if (testIsRunning) {
                return;
            }

            const device = event.payload;
            if (device.features && device.mode === 'initialize') {
                await new Promise(resolve => setTimeout(resolve, 2000));
                await TrezorConnect.loadDevice({
                    device,
                    pin: '',
                    label: 'THP device',
                    passphrase_protection: true,
                    mnemonics: ['all all all all all all all all all all all all'],
                    skip_checksum: true,
                });
            }

            if (!device.features && device.thp?.properties) {
                // start pairing
                const result = await getFeatures(device);
                if (!result.success) {
                    process.exit(1);
                }
            } else {
                testIsRunning = true;
                runTestCase(device);
            }
        }

        if (event.type === 'device-thp_credentials_changed') {
            const { credentials } = event.payload;
            console.log('THP credentials', event.payload.credentials);
            const state = readCliState();
            if (!state.credentials.find(c => c.credential === credentials.credential)) {
                state.credentials.push(credentials);
                writeCliState(state);
            }
        }

        if (event.type === 'device-thp_pairing_status_changed') {
            if (event.payload.status === 'failed') {
                console.warn('THP phase error', event.payload.message);
            } else {
                console.warn('THP phase changed', event.payload.status);
            }
        }
    });

    TrezorConnect.on('UI_EVENT', async event => {
        console.warn('UI_EVENT', event.type);

        if (event.type === 'ui-request_confirmation') {
            return TrezorConnect.uiResponse({
                type: 'ui-receive_confirmation',
                payload: true,
            });
        }

        if (event.type === 'ui-request_passphrase') {
            if (args['cancel-passphrase']) {
                return TrezorConnect.cancel();
            }
            if (args['cancel-passphrase-ui']) {
                // respond with no passphrase
                // @ts-expect-error
                return TrezorConnect.uiResponse({
                    type: 'ui-receive_passphrase',
                });
            }

            const value = args.passphrase || '';
            TrezorConnect.uiResponse({
                type: 'ui-receive_passphrase',
                payload: { value, passphraseOnDevice: args['passphrase-on-device'] },
            });
        }

        if (event.type === 'ui-request_thp_pairing') {
            const tag = await waitForPairingTag(event);
            if (tag) {
                TrezorConnect.uiResponse({
                    type: 'ui-receive_thp_pairing_tag',
                    payload: { tag },
                });
            } else {
                return TrezorConnect.cancel();
            }
        }

        if (event.type === 'ui-button') {
            if (!isDebugLinkInteraction('button')) {
                const resp = await waitForStdio(
                    `Confirm ${event.payload.code} (${event.payload.name}) on device or type [c] for Cancel:`,
                ).promise;
                if (resp === 'c') {
                    TrezorConnect.cancel();
                }
            } else {
                await debugLinkDecision();
            }
        }
    });

    let pairingMethods: any[] = ['CodeEntry', 'QrCode', 'NFC', 'SkipPairing'];
    if (args.pairing === 'none') {
        pairingMethods = ['SkipPairing'].concat(pairingMethods.filter(m => m === 'SkipPairing'));
    }
    if (args.pairing === 'qr') {
        pairingMethods = ['QrCode'].concat(pairingMethods.filter(m => m === 'QrCode'));
    }
    if (args.pairing === 'nfc') {
        pairingMethods = ['NFC'].concat(pairingMethods.filter(m => m === 'NFC'));
    }

    await initDebugLink();
    const transport = await getTransport();

    await TrezorConnect.init({
        manifest: { appUrl: 'a', appName: 'TrezorConnect Cli', email: 'b' },
        transports: [transport],
        pendingTransportEvent: false,
        debug: args.debug,
        thp: {
            appName: 'TrezorConnect Cli',
            hostName: 'localhost',
            knownCredentials: getThpCredentials(),
            pairingMethods,
        },
    });
};

run();
