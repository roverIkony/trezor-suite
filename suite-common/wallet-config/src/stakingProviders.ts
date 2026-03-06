export type StakingProviderId = 'everstake';

export type StakingProvider = {
    id: StakingProviderId;
    name: string;
    solanaVoterPubkeys: string[];
    cardanoPoolIds: string[];
    ethereumPoolNames: string[];
};

export const EVERSTAKE_SOLANA_MAINNET_VALIDATOR = '9QU2QSxhb24FUX3Tu2FpczXjpK3VYrvRudywSZaM29mF';
export const EVERSTAKE_SOLANA_DEVNET_VALIDATOR = 'GkqYQysEGmuL6V2AJoNnWZUz2ZBGWhzQXsJiXm2CLKAN';

export const EVERSTAKE_PROVIDER: StakingProvider = {
    id: 'everstake',
    name: 'Everstake',
    solanaVoterPubkeys: [EVERSTAKE_SOLANA_MAINNET_VALIDATOR, EVERSTAKE_SOLANA_DEVNET_VALIDATOR],
    cardanoPoolIds: [
        'pool1sysgx87cwxnqy0pqn8g97gdhd0dmre9rw3jvpn2k7apuwa7cgkn',
        'pool1n0uxgs5qfk5n9xl7qvq9jt8zuu02cntrsjnjayjlqtejyffnemj',
        'pool13rt3ngkek4l876980ect869cu978d36dcyh22ts4nwuf7ncq02u',
    ],
    ethereumPoolNames: ['Everstake'],
};

export const STAKING_PROVIDERS: readonly StakingProvider[] = [EVERSTAKE_PROVIDER];

export const getStakingProviderBySolanaVoterPubkey = (
    voterPubkey: string,
): StakingProvider | undefined =>
    STAKING_PROVIDERS.find(provider => provider.solanaVoterPubkeys.includes(voterPubkey));

export const getStakingProviderByCardanoPoolId = (poolId: string): StakingProvider | undefined =>
    STAKING_PROVIDERS.find(provider => provider.cardanoPoolIds.includes(poolId));

export const getStakingProviderByEthereumPoolName = (
    poolName: string,
): StakingProvider | undefined =>
    STAKING_PROVIDERS.find(provider => provider.ethereumPoolNames.includes(poolName));
