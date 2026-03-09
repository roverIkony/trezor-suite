import React from 'react';

import { Box, Card, HStack, Text } from '@suite-native/atoms';
import { Icon, type IconName } from '@suite-native/icons';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles';

import { type EarnPromoSectionType } from '../types';

const cardStyle = prepareNativeStyle(_ => ({
    borderBottomWidth: 0,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    marginBottom: 0,
    overflow: 'hidden',
}));

type EarnPromoListHeaderProps = {
    item: EarnPromoSectionType;
};

export const EarnPromoListHeader = React.memo(({ item }: EarnPromoListHeaderProps) => {
    const { applyStyle } = useNativeStyles();

    const sectionIcon: IconName = item === 'staking' ? 'piggyBank' : 'coins';
    const sectionTitle = item === 'staking' ? 'Staking' : 'Stablecoin yield';

    return (
        <Card borderColor="borderElevation1" noPadding noShadow style={applyStyle(cardStyle)}>
            <Box paddingHorizontal="sp20" paddingVertical="sp8">
                <HStack alignItems="center" spacing="sp8">
                    <Icon name={sectionIcon} color="iconSubdued" size="mediumLarge" />
                    <Text variant="body-md" color="textSubdued">
                        {sectionTitle}
                    </Text>
                </HStack>
            </Box>
        </Card>
    );
});
