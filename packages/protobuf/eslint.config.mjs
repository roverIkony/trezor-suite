import { eslint, globalNoExtraneousDependenciesDevDependencies } from '@trezor/eslint';

export default [
    ...eslint,
    {
        rules: {
            // 'no-console': 'off',

            'import/no-extraneous-dependencies': [
                'error',
                {
                    devDependencies: [
                        ...globalNoExtraneousDependenciesDevDependencies,
                        '**/scripts/**', // @bufbuild/protoplugin + protobufjs
                        '**/tests/**', // protobufjs
                    ],
                },
            ],
        },
    },
];
