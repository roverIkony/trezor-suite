// receive with ThpAck

import { protobufManager } from '@trezor/protobuf';
import { thp as protocolThp } from '@trezor/protocol';

import { THP_STATE_ERROR } from '../errors';
import { thpLoop } from './loop';
import type { CommonProps } from './receiveExpectedMessage';
import { receive } from '../utils/receive';
import { error } from '../utils/result';

export const receiveThpMessage = async ({
    thpState,
    apiRead,
    apiWrite,
    signal,
    logger,
    skipAck,
}: Omit<CommonProps, 'chunks'>) => {
    if (!thpState) {
        return error({ error: THP_STATE_ERROR, message: 'ThpStateMissing' });
    }

    const result = await thpLoop({
        thpState,
        apiRead,
        apiWrite,
        signal,
        logger,
        chunks: [],
        skipAck,
        receiveOnly: true,
    });

    // NOTE: result should never be empty
    return result ?? error({ error: THP_STATE_ERROR, message: 'MissingResponse' });
};

export type ParseThpMessageProps = {
    messages: any;
    decoded: Extract<Awaited<ReturnType<typeof receive>>, { success: true }>['payload'];
    thpState?: protocolThp.ThpState;
};

export const parseThpMessage = ({ decoded, thpState }: ParseThpMessageProps) => {
    const message = protocolThp.decode(
        decoded,
        (messageType, data) => protobufManager.decode(messageType, data),
        // (messageType, data) => {
        //     try {
        //         const d = pbRoot.decode(messageType, data);

        //         return d;
        //     } catch (e) {
        //         console.warn('DECODE ERRO', messageType, e);

        //         return decodeMessage(messages, messageType, data);
        //     }

        //     return decodeMessage(messages, messageType, data);
        // },
        thpState,
    );

    return message;
};
