import { ReactNode } from 'react';

import { SectionItem } from 'src/components/suite';
import { SettingsAnchorValue } from 'src/constants/suite/anchors';
import { useAnchor } from 'src/hooks/suite/useAnchor';

type SettingsSectionItemProps = {
    anchorId: SettingsAnchorValue;
    children: ReactNode;
};

/**
 * Should be moved to @suite/settings-components as soon as possible.
 * Cant be moved now due to useAnchor hook.
 * @deprecated
 */
export const SettingsSectionItem = ({ anchorId, children }: SettingsSectionItemProps) => {
    const { anchorRef, shouldHighlight } = useAnchor(anchorId);

    return (
        <SectionItem data-testid={anchorId} ref={anchorRef} shouldHighlight={shouldHighlight}>
            {children}
        </SectionItem>
    );
};
