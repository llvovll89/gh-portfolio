import { useSyncExternalStore } from "react";
import { SETTINGS_UPDATED_EVENT } from "../constants/settings";
import { getGeneralSettings } from "../utils/generalSettings";

const subscribe = (onChange: () => void) => {
    window.addEventListener(SETTINGS_UPDATED_EVENT, onChange);
    return () => window.removeEventListener(SETTINGS_UPDATED_EVENT, onChange);
};

export const useGeneralSettings = () => useSyncExternalStore(subscribe, getGeneralSettings);
