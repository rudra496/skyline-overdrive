const HIGH_CONTRAST_STORAGE_KEY = "skyline_overdrive_high_contrast_v1";

export function loadHighContrastPreference(storage) {
  try {
    const preferenceStorage = storage ?? globalThis.localStorage;
    return preferenceStorage.getItem(HIGH_CONTRAST_STORAGE_KEY) === "true";
  } catch (_) {
    return false;
  }
}

export function saveHighContrastPreference(enabled, storage) {
  try {
    const preferenceStorage = storage ?? globalThis.localStorage;
    preferenceStorage.setItem(HIGH_CONTRAST_STORAGE_KEY, String(Boolean(enabled)));
  } catch (_) {}
}