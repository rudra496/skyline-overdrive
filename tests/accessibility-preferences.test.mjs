import assert from "node:assert/strict";
import test from "node:test";

const preferences = await import("../accessibility-preferences.mjs").catch(() => ({}));

function createStorage(value = null) {
  return {
    value,
    getItem() { return this.value; },
    setItem(_key, nextValue) { this.value = nextValue; },
  };
}

test("high-contrast preference defaults off and persists toggles", () => {
  const { loadHighContrastPreference, saveHighContrastPreference } = preferences;
  assert.equal(typeof loadHighContrastPreference, "function");
  assert.equal(typeof saveHighContrastPreference, "function");

  const storage = createStorage();
  assert.equal(loadHighContrastPreference(storage), false);

  saveHighContrastPreference(true, storage);
  assert.equal(loadHighContrastPreference(storage), true);

  saveHighContrastPreference(false, storage);
  assert.equal(loadHighContrastPreference(storage), false);
});

test("high-contrast preference ignores invalid values and unavailable storage", () => {
  const { loadHighContrastPreference, saveHighContrastPreference } = preferences;
  assert.equal(typeof loadHighContrastPreference, "function");
  assert.equal(typeof saveHighContrastPreference, "function");

  assert.equal(loadHighContrastPreference(createStorage("yes")), false);
  assert.equal(loadHighContrastPreference({ getItem() { throw new Error("blocked"); } }), false);
  assert.doesNotThrow(() => saveHighContrastPreference(true, { setItem() { throw new Error("blocked"); } }));
});