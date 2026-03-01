import { useState } from 'react';

import { Translation } from '@suite/intl';

import { SettingsSectionItem } from 'src/components/settings/SettingsSectionItem';
import { ActionButton, ActionColumn, TextColumn } from 'src/components/suite';
import { SettingsAnchor } from 'src/constants/suite/anchors';

import { ChangeServerModal } from './ChangeServerModal';

export const LabelingServers = () => {
    const [showChangeServerModal, setShowChangeServerModal] = useState(false);

    const toggleChangeServerModal = () => {
        setShowChangeServerModal(!showChangeServerModal);
    };

    return (
        <>
            {showChangeServerModal && <ChangeServerModal onCancel={toggleChangeServerModal} />}
            <SettingsSectionItem anchorId={SettingsAnchor.LabelingServers}>
                <TextColumn
                    title={<Translation id="TR_LABELING_SYNCED_THROUGH_TREZOR_SERVERS" />}
                    description={<Translation id="TR_LABELING_SERVERS_DESCRIPTION" />}
                />
                <ActionColumn>
                    <ActionButton
                        intent="brand"
                        onClick={toggleChangeServerModal}
                        data-testid="@settings/labeling-servers-change"
                    >
                        <Translation id="TR_LABELING_SERVERS_CHANGE" />
                    </ActionButton>
                </ActionColumn>
            </SettingsSectionItem>
        </>
    );
};
