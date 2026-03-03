// import { DescField, create, fromBinary, fromJson, toBinary, toJson } from '@bufbuild/protobuf';
import * as ProtoBuf from 'protobufjs/light';

import * as messagesJson from '../messages.json';
import { decode } from './protobufjs/decode';
import { encode } from './protobufjs/encode';
import * as bitcoin from '../src/definitions/messages-bitcoin_pb';
import * as common from '../src/definitions/messages-common_pb';
import * as thp from '../src/definitions/messages-thp_pb';
import * as tron from '../src/definitions/messages-tron_pb';
import * as messageTypes from '../src/definitions/messages_pb';
import * as options from '../src/definitions/options_pb';
import { ProtobufManager } from '../src/manager';

const createProtobufRoot = () => ProtoBuf.Root.fromJSON(messagesJson);

const theRoot = ProtobufManager();
[bitcoin, common, thp, messageTypes, options, tron].forEach(m => {
    theRoot.load(m as any);
});

const FIXTURES = [
    { name: 'Failure', bytes: '08110000', params: { code: 1 } },
    {
        name: 'GetAddress',
        bytes: '08031207426974636f696e1800225d0a4f0a4b08001000180022202fb77e25cd3e2e034bcbafa1f81ec7e4caf927b06c87db296f1186208315525e322103f645ec6544a92f951f3bca16a2bc1c56846d065594db222725d59b9902528385100212001200120430313031180228013800',
        params: {
            address_n: [3],
            coin_name: 'Bitcoin',
            show_display: false,
            multisig: {
                pubkeys: [
                    {
                        node: {
                            depth: 0,
                            child_num: 0,
                            fingerprint: 0,
                            public_key:
                                '03f645ec6544a92f951f3bca16a2bc1c56846d065594db222725d59b9902528385',
                            chain_code:
                                '2fb77e25cd3e2e034bcbafa1f81ec7e4caf927b06c87db296f1186208315525e',
                        },
                        address_n: [2],
                    },
                ],
                signatures: ['', '', Buffer.from('0101')],
                m: 2,
            },
            script_type: 'SPENDMULTISIG',
            chunkify: false,
        },
    },
    {
        name: 'TronUnfreezeBalanceV2Contract',
        bytes: '0a1541f2cd810c48c401d392ead3c6e1e1cb9f57750a581080ade204',
        params: {
            owner_address: '41f2cd810c48c401d392ead3c6e1e1cb9f57750a58',
            balance: 10000000,
        },
    },
    {
        name: 'TronSignTx',
        bytes: '08ac8080800808c381808008088080808008080008001202f2b71a08fb75c38816f843ef20e8b7b08fc7333088c4e38ec733',
        params: {
            address_n: [2147483692, 2147483843, 2147483648, 0, 0],
            ref_block_bytes: 'f2b7',
            ref_block_hash: 'fb75c38816f843ef',
            expiration: 1771437825000,
            timestamp: 1771436565000,
            fee_limit: undefined,
            data: undefined,
        },
    },
];

describe('Encode/decode and compare with protobufjs', () => {
    FIXTURES.forEach(f => {
        it(`Encode ${f.name}`, () => {
            const newResult = theRoot.encode(f.name, f.params);

            const pb = createProtobufRoot();
            const oldResult = encode(pb.lookup(f.name) as any, f.params);

            expect(newResult.message.compare(oldResult)).toEqual(0);
        });
        it(`Decode ${f.name}`, () => {
            const newResultByName = theRoot.decode(f.name, Buffer.from(f.bytes, 'hex'));
            // const newResultById = theRoot.decode(
            //     newResultByName.messageType,
            //     Buffer.from(f.bytes, 'hex'),
            // );

            const pb = createProtobufRoot();
            const oldResult = decode(pb.lookup(f.name) as any, Buffer.from(f.bytes, 'hex'));

            expect(newResultByName.message).toEqual(oldResult);
            // expect(newResultById.message).toEqual(oldResult);
        });
    });
});
