import { describe, it, expect } from "vitest";
import { evaluatePasswordRules } from "../src/components/auth/PasswordStrength";

describe("Password and Pincode Validation Logic", () => {
  it("evaluates password rules correctly", () => {
    // Empty password
    const emptyRules = evaluatePasswordRules("");
    expect(emptyRules.every((r) => !r.valid)).toBe(true);

    // Partial password (no special, no number, no upper)
    const partialRules = evaluatePasswordRules("abcdefgh");
    expect(partialRules.find((r) => r.key === "pwd_rule_length").valid).toBe(true);
    expect(partialRules.find((r) => r.key === "pwd_rule_lower").valid).toBe(true);
    expect(partialRules.find((r) => r.key === "pwd_rule_upper").valid).toBe(false);
    expect(partialRules.find((r) => r.key === "pwd_rule_number").valid).toBe(false);
    expect(partialRules.find((r) => r.key === "pwd_rule_special").valid).toBe(false);

    // Full valid password
    const strongRules = evaluatePasswordRules("SecurePass123!");
    expect(strongRules.every((r) => r.valid)).toBe(true);
  });

  it("checks Mysuru pincode pattern correctly", () => {
    const isMysuruPincode = (pincode) => /^\d{6}$/.test(pincode) && pincode.startsWith("570");

    expect(isMysuruPincode("570001")).toBe(true);
    expect(isMysuruPincode("570020")).toBe(true);
    expect(isMysuruPincode("560001")).toBe(false); // Bengaluru
    expect(isMysuruPincode("5700")).toBe(false); // Too short
    expect(isMysuruPincode("5700001")).toBe(false); // Too long
    expect(isMysuruPincode("57000a")).toBe(false); // Non-digit
  });
});

