import { useState } from 'react';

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
                    title="Synced through Trezor servers (default)"
                    description="Your labels are synced through Trezor servers. You can connect to your own server for more privacy and control"
                />
                <ActionColumn>
                    <ActionButton
                        intent="brand"
                        onClick={toggleChangeServerModal}
                        data-testid="@settings/labeling-servers-change"
                    >
                        Change
                    </ActionButton>
                </ActionColumn>
            </SettingsSectionItem>
        </>
    );
};
