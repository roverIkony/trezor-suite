import { ReactNode } from 'react';
import { useSelector } from 'react-redux';

import { Card, Column, IconName, InfoItem, Tooltip } from '@trezor/components';
import { BreakpointFlags, spacings } from '@trezor/theme';

const selectWindowBreakpoints = (state: { window: BreakpointFlags }) => state.window;

type SettingsSectionProps = {
    title: ReactNode;
    icon?: IconName;
    className?: string;
    children?: ReactNode;
    tooltipText?: ReactNode;
};

export const SettingsSection = ({ title, icon, children, tooltipText }: SettingsSectionProps) => {
    const { isBelowLaptop } = useSelector(selectWindowBreakpoints);
    const width = isBelowLaptop ? '100%' : 250;

    return (
        <InfoItem
            ellipsisLineCount={0}
            direction={isBelowLaptop ? 'column' : 'row'}
            labelWidth={width}
            iconName={icon}
            label={
                <Tooltip hasIcon content={tooltipText}>
                    {title}
                </Tooltip>
            }
            intent="neutral"
            priority="primary"
            typographyStyle="headline-sm"
            verticalAlignment="start"
        >
            <Card>
                <Column gap={spacings.xxl} hasDivider>
                    {children}
                </Column>
            </Card>
        </InfoItem>
    );
};
