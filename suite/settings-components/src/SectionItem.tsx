import { HTMLAttributes, forwardRef } from 'react';
import { useSelector } from 'react-redux';

import { Flex } from '@trezor/components';
import { BreakpointFlags } from '@trezor/theme';

import { OutlineHighlight } from './OutlineHighlight';

const selectWindowBreakpoints = (state: { window: BreakpointFlags }) => state.window;

interface SectionItemProps extends HTMLAttributes<HTMLDivElement> {
    shouldHighlight?: boolean;
}

export const SectionItem = forwardRef<HTMLDivElement, SectionItemProps>(
    ({ children, shouldHighlight, ...rest }, ref) => {
        const { isBelowMobile } = useSelector(selectWindowBreakpoints);

        return (
            <div ref={ref} {...rest}>
                <OutlineHighlight shouldHighlight={shouldHighlight}>
                    <Flex
                        direction={isBelowMobile ? 'column' : 'row'}
                        alignItems={isBelowMobile ? 'normal' : 'center'}
                    >
                        {children}
                    </Flex>
                </OutlineHighlight>
            </div>
        );
    },
);
