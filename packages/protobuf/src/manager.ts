import {
    AnyDesc,
    DescEnum,
    DescExtension,
    DescField,
    DescMessage,
    ScalarType,
    fromBinary,
    fromJson,
    toBinary,
    toJson,
} from '@bufbuild/protobuf';

const fixEncodeField = (field: DescField, value: any) => {
    if (value === undefined) {
        return value;
    }
    if (field.scalar === ScalarType.STRING) {
        console.warn('encode patch ScalarType.STRING', field.name, value);

        if (typeof value === 'number') {
            return value.toString(); // Features.model
        }

        return value;
    } else if (field.scalar === ScalarType.BYTES) {
        console.warn('encode patch ScalarType.BYTES', field.name, value);
        if (typeof value === 'string') {
            return value.length === 0 ? Buffer.alloc(0) : Buffer.from(value, 'hex');
        } else {
            return Buffer.from(value);
        }
        // } else if ([ScalarType.UINT32, ScalarType.UINT64].includes(field.scalar!)) {
        //     return typeof value === 'number' ? value.toString() : value;
    } else {
        console.warn('encode patch unspecified', field.name, value);

        return value;
    }
};

const fixDecodeField = (field: DescField, value: any) => {
    // [compatibility]: optional undefined keys should be null. Example: Features.fw_major.
    // if (field.optional && typeof value === 'undefined') {
    if (value === undefined) {
        return null;
    }

    if (field.scalar === ScalarType.BYTES) {
        return Buffer.from(value, 'base64').toString('hex');
    } else if (
        [ScalarType.UINT32, ScalarType.UINT64, ScalarType.SINT32, ScalarType.SINT64].includes(
            field.scalar!,
        )
    ) {
        return Number(value);
    } else {
        console.warn('decode patch unspecified value', field.name, field.fieldKind);

        return value;
    }
};

const fixSchema = (
    schema: DescMessage,
    data: any, // Record<string, any>,
    patchFunction: (field: DescField, value: any) => any,
) => {
    const dataKeys: typeof data = {};
    schema.fields.forEach(field => {
        const value = data && data[field.name];

        if (field.fieldKind === 'list') {
            if (!Array.isArray(value)) {
                dataKeys[field.name] = [];
            } else if (field.listKind === 'message') {
                dataKeys[field.name] = value.map(v => fixSchema(field.message, v, patchFunction));
            } else if (field.listKind === 'scalar') {
                dataKeys[field.name] = value.map(v => patchFunction(field, v));
            } else {
                dataKeys[field.name] = value; // enum
            }
        } else if (field.fieldKind === 'message') {
            dataKeys[field.name] = value
                ? fixSchema(field.message, value, patchFunction)
                : undefined;
        } else if (field.fieldKind === 'scalar') {
            dataKeys[field.name] = patchFunction(field, value);
        } else if (field.fieldKind === 'enum') {
            dataKeys[field.name] = value;
        } else {
            if (field.fieldKind === 'map') {
                console.warn('Patch for map defined', field.name, value);
            }
            dataKeys[field.name] = value; // map (TODO: do we use "map" anywhere?)
        }

        if (dataKeys[field.name] === undefined) {
            delete dataKeys[field.name];
        }
    });

    return dataKeys;
};

export const ProtobufManager = () => {
    const messages: Record<string, DescMessage | undefined> = {};
    const extensions: Record<string, DescExtension | undefined> = {};
    const enums: Record<string, DescEnum | undefined> = {};

    // const load = (module: Record<string, AnyDesc>) => {
    const load = (modules: any | any[]) => {
        if (Array.isArray(modules)) {
            modules.forEach(m => load(m));
        } else {
            Object.keys(modules).forEach(key => {
                const def = modules[key];
                if (def.kind && def.kind !== 'file') {
                    if (messages[key]) {
                        console.warn(`Message ${key} already loaded`);
                    }
                    if (def.kind === 'message') {
                        messages[key] = def;
                    } else if (def.kind === 'extension') {
                        extensions[key] = def;
                    } else if (def.kind === 'enum') {
                        enums[def.name] = def;
                    } else {
                        // TODO THIS
                        console.error('Loading something else', key, def.name, def.kind);
                        // messages[key] = def as unknown as DescMessage;
                    }
                }
            });
        }
    };

    // (wire_type) is a custom option this is why it is to be found '$unknown' options
    // as { no: option_id, data: Uint8Array }
    const getWiredType = (schema: AnyDesc) => {
        const opt = schema.proto.options?.['$unknown'] || [];
        if (opt.length === 0) {
            return;
        }

        const wireType = extensions['wire_type'];
        const options = opt.find(o => o.no === wireType?.number);

        return options ? options.data[0] : undefined;
    };

    const findSchema = (nameOrId: number | string) => {
        const messageTypeEnum = enums['MessageType'];
        const thpMessageTypeEnum = enums['ThpMessageType'];

        if (typeof nameOrId === 'string') {
            const schema = messages[nameOrId + 'Schema'];
            if (!schema) throw new Error(`Schema ${nameOrId} not found`); // TODO

            const mtEnum =
                Object.values(messageTypeEnum?.values || {}).find(
                    k => k.name === 'MessageType_' + schema.name,
                ) ||
                Object.values(thpMessageTypeEnum?.values || {}).find(
                    k => k.name === 'ThpMessageType_' + schema.name,
                );

            const messageType = mtEnum ? mtEnum.number : -1; // TODO: -1 it is possible in thp,  dangerous to use, missing ThpMessageType

            return {
                schema,
                messageType: getWiredType(schema) || messageType,
                messageName: nameOrId,
            };
        }

        const mtt = messageTypeEnum?.value[nameOrId] || thpMessageTypeEnum?.value[nameOrId];
        if (!mtt) {
            throw new Error(`MessageType ${nameOrId} not found`);
        }

        const messageName = mtt.name.replace('ThpMessageType_', '').replace('MessageType_', '');
        const schema = messages[messageName + 'Schema'];
        if (!schema) {
            throw new Error(`Schema ${messageName} not found`);
        }

        return {
            schema,
            messageType: getWiredType(schema) || nameOrId,
            messageName,
        };
    };

    const encode = (messageName: string, data: any) => {
        const { schema, messageType } = findSchema(messageName);
        if (!schema) throw new Error(`Schema ${messageName} not found`);

        const dataKeys = fixSchema(schema, data, fixEncodeField);
        const msg = fromJson(schema, dataKeys);
        const bytes = toBinary(schema, msg);

        return {
            messageType,
            message: Buffer.from(bytes),
        };
    };

    const decode = (type: string | number, data: any) => {
        const { schema, messageName } = findSchema(type);
        if (!schema) throw new Error(`Schema ${type} not found`);

        // FW issue. the length of the message is set to 20 but should be 2
        // https://github.com/trezor/trezor-firmware/pull/6549
        if (data.subarray(0, 2).compare(Buffer.from('0811', 'hex')) === 0) {
            data = data.subarray(0, 2);
        }

        const decoded = fromBinary(schema, data, { readUnknownFields: false }); // , { readUnknownFields: true }
        const json = toJson(schema, decoded, { useProtoFieldName: true });
        const message = fixSchema(schema, json, fixDecodeField);

        return {
            // messageType,
            type: messageName,
            message,
        } as any; // TODO: type needs to be strongly typed
    };

    return {
        load,
        findSchema,
        encode,
        decode,
    };
};
