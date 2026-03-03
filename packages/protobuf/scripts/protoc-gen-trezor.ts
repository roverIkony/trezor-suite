#!/usr/bin/env tsx

import { createEcmaScriptPlugin, runNodeJs } from '@bufbuild/protoplugin';

function parseOptions(options: any) {
    // console.log('PARSSE OPTIONS', options);

    return { logRequests: true };
}

// This annotation informs bundlers that the succeeding function call is free of
// side effects. This means the symbol can be removed from the module during
// tree-shaking if it is unused.
// See https://github.com/bufbuild/protobuf-es/pull/470
// const pure = '/*@__PURE__*/';

function generateTs(schema: any) {
    // console.log('generateTs', options);
    for (const file of schema.files) {
        const f = schema.generateFile(file.name + '_trezor.ts');
        f.preamble(file);

        // const { GenFile } = f.runtime.codegen;
        // const fileDesc = f.importSchema(file);
        // //generateDescDoc(f, file);
        // f.print(f.export('const', fileDesc.name), ': ', GenFile, ' = ', pure);
        f.print("import { CloneType, Static, Type } from '@trezor/schema-utils';");
        f.print();

        for (const desc of schema.typesInFile(file)) {
            // f.print('export type ', desc.name, ' = {');
            // f.print('    //', desc.kind, '=', desc.name, Object.keys(desc).join('..'), ';');
            // f.print('};');
            // f.print();

            f.print('export type ', desc.name, ' = Static<typeof ', desc.name, '>;');
            f.print('export const ', desc.name, ' = Type.Object(');
            f.print('{');
            f.print('    address: Type.String(),');
            f.print('},');
            f.print('{ $id:', "'", desc.name, "'", '},');
            f.print(');');
            f.print();

            //             export const TextMemo = Type.Object(
            //     {
            //         text: Type.String(),
            //     },
            //     { $id: 'TextMemo' },
            // );
        }
    }
}

function generateJs(_options: any) {
    // console.log('generateTJs', options);
}

function generateDts(_options: any) {
    // console.log('generateDts', options);
}

export const protocGenTrezorValidate = createEcmaScriptPlugin({
    name: 'trezor-validate',
    version: `v1`,
    parseOptions,
    generateTs,
    generateJs,
    generateDts,
});

runNodeJs(protocGenTrezorValidate);

// module.exports = {
//     protocGenTrezorValidate,
// };

// const plugin = {
//     name: 'trezor-validate',
//     version: 'v1',
// };

// runNodeJs(
//     createPlugin(plugin, ctx => {
//         for (const file of ctx.files) {
//             const generated = ctx.generateFile(file.name.replace('.proto', '_validation.ts'));

//             generated.print('/* AUTO-GENERATED */\n');
//             generated.print("import { schema as s } from '@trezor/schema-utils';\n\n");

//             for (const msg of file.messages) {
//                 generated.print(`export const ${msg.name}Validation = s.object({\n`);

//                 for (const field of msg.fields) {
//                     const type = mapField(field);
//                     generated.print(`  ${field.name}: ${type},\n`);
//                 }

//                 generated.print('});\n\n');
//             }
//         }
//     }),
// );

// function mapField(field) {
//     if (field.scalar === 'string') return 's.string()';
//     if (field.scalar === 'uint64') return 's.union([s.number(), s.string(), s.bigint()])';
//     if (field.scalar === 'bool') return 's.boolean()';

//     return 's.any()';
// }
