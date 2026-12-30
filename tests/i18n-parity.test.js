import { describe, it, expect } from "vitest";
import en from "../src/i18n/en.json";
import kn from "../src/i18n/kn.json";

function getLeafKeys(obj, prefix = "") {
  let keys = [];
  for (const [key, value] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === "object" && !Array.isArray(value)) {
      keys = keys.concat(getLeafKeys(value, fullKey));
    } else {
      keys.push(fullKey);
    }
  }
  return keys;
}

describe("i18n Language Key Parity", () => {
  it("en and kn translation dictionaries must have 100% identical keys", () => {
    const enKeys = getLeafKeys(en).sort();
    const knKeys = getLeafKeys(kn).sort();

    const missingInKn = enKeys.filter((k) => !knKeys.includes(k));
    const missingInEn = knKeys.filter((k) => !enKeys.includes(k));

    expect(missingInKn).toEqual([]);
    expect(missingInEn).toEqual([]);
    expect(knKeys.length).toBe(enKeys.length);
  });
});

