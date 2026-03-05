#!/usr/bin/env tsx

import { createEcmaScriptPlugin, runNodeJs } from '@bufbuild/protoplugin';

function parseOptions() {
    return { logRequests: true };
}

function generateTs() {
    //
}

function generateJs() {
    //
}

function generateDts() {
    //
}

export const protocGenTrezorValidate = createEcmaScriptPlugin({
    name: 'trezor-plugin',
    version: `v1`,
    parseOptions,
    generateTs,
    generateJs,
    generateDts,
});

runNodeJs(protocGenTrezorValidate);
