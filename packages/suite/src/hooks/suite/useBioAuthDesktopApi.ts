import { useCallback, useRef, useState } from 'react';

import { useTranslation } from '@suite/intl';
import { isMacOs } from '@trezor/env-utils';

import {
    requestBioAuthChangeThunk,
    requestBioAuthValidationThunk,
} from 'src/actions/suite/bioAuthThunks';

import { useDispatch } from './useDispatch';
import { useSelector } from './useSelector';

export const useBioAuthDesktopApi = () => {
    const { isBioAuthAvailable, isBioAuthEnabled, isBioAuthValidationRequired, cancelled } =
        useSelector(state => ({
            isBioAuthAvailable: state.bioAuth.bioAuthAvailable,
            isBioAuthEnabled: state.bioAuth.bioAuthEnabled,
            isBioAuthValidationRequired: state.bioAuth.bioAuthValidationRequired,
            cancelled: state.bioAuth.cancelled,
        }));

    const { translationString } = useTranslation();
    const dispatch = useDispatch();
    const messageSuccess = translationString(
        isMacOs() ? 'TR_BIO_AUTH_SYSTEM_MESSAGE_MAC' : 'TR_BIO_AUTH_SYSTEM_MESSAGE_WIN',
    );
    const messageError = translationString('TR_BIO_AUTH_FAILED');
    const [isCallInProgress, setIsCallInProgress] = useState(false);
    const isCallInProgressRef = useRef(false);
    const [optimisticUpdateIsBioAuthEnabled, setOptimisticUpdateIsBioAuthEnabled] = useState<
        boolean | null
    >(null);

    const requestBioAuthChange = useCallback(async () => {
        if (isCallInProgressRef.current) return;
        isCallInProgressRef.current = true;
        setIsCallInProgress(true);
        const nextValue = !isBioAuthEnabled;
        setOptimisticUpdateIsBioAuthEnabled(nextValue);

        // Release DOM focus so Chromium's keyboard pipeline doesn't intercept
        // keystrokes meant for the Windows Hello credential dialog's PIN input.
        if (document.activeElement instanceof HTMLElement) {
            document.activeElement.blur();
        }

        await dispatch(
            requestBioAuthChangeThunk({
                payload: nextValue,
                messageSuccess,
                messageError,
            }),
        );
        isCallInProgressRef.current = false;
        setIsCallInProgress(false);
        setOptimisticUpdateIsBioAuthEnabled(null);
    }, [dispatch, isBioAuthEnabled, setIsCallInProgress, messageSuccess, messageError]);

    const requestBioAuthValidation = useCallback(async () => {
        if (isCallInProgressRef.current) return;
        isCallInProgressRef.current = true;
        setIsCallInProgress(true);
        await dispatch(requestBioAuthValidationThunk({ messageSuccess, messageError }));
        isCallInProgressRef.current = false;
        setIsCallInProgress(false);
    }, [dispatch, messageSuccess, messageError]);

    return {
        isBioAuthEnabled,
        isBioAuthAvailable,
        isBioAuthValidationRequired,
        requestBioAuthChange,
        requestBioAuthValidation,
        isCallInProgress,
        optimisticUpdateIsBioAuthEnabled,
        cancelled,
    };
};
