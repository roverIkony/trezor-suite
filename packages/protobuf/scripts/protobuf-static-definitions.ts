import * as P from '@bufbuild/protoc-gen-es';
import { execSync } from 'child_process';

require('@bufbuild/protoc-gen-es'); // unused-dependencies, in fact used in buf.gen.yaml
//
// --plugin=protoc-gen-es=./node_modules/.bin/protoc-gen-es \

// const CMD1 = `npx protoc \
// --plugin=protoc-gen-trezor-validate=~/Workspace/suite/packages/protobuf/scripts/protoc-gen-trezor-validate.js \
// --trezor-validate_out ./packages/protobuf/gen \
// --proto_path ../trezor-firmware-probuf-update/common/protob \
// --es_out ./packages/protobuf/gen \
// --es_opt json_types=1 \
// messages-thp.proto`;

// const CMD = `buf generate`;
const PREPARE = `rm -rf gen && mkdir gen && cp ../../../trezor-firmware-probuf-update/common/protob/*.proto gen`;
const CLEANUP = `rm gen/*.proto`;

//messages-ble.proto messages-debug.proto messages-evolu.proto messages-ripple.proto messages-tron.proto messages-bootloader.proto messages-definitions.proto messages-management.proto messages-solana.proto messages-webauthn.proto messages-cardano.proto messages-eos.proto messages-monero.proto messages-stellar.proto  messages.proto messages-benchmark.proto messages-common.proto messages-ethereum-eip712.proto  messages-nem.proto messages-tezos.proto options.proto messages-bitcoin.proto messages-crypto.proto messages-ethereum.proto messages-nostr.proto messages-thp.proto`;

const foo = () => {
    execSync(PREPARE);
    execSync('yarn build:buf');
    execSync(CLEANUP);
    // execSync(CMD);
    if (P) {
        //
    }
};

foo();

// const CMD = `npx protoc \
// --plugin=protoc-gen-trezor-validate=./protoc-gen-trezor-validate.js \
// --proto_path ./common/protob \
// --es_out ./packages/protobuf/gen \
// --es_opt json_types=1 \
// messages-thp.proto`;

// if (require.main === module) {
// }
