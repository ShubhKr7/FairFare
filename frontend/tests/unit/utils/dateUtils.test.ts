// Unit tests for dateUtils utility functions
import { describe, it, expect } from "vitest";
import { formatDateForPicker, MONTH_NAMES } from "../../../src/utils/dateUtils";

describe("dateUtils", () => {
  describe("MONTH_NAMES", () => {
    it("contains all 12 month names in order", () => {
      expect(MONTH_NAMES).toEqual([
        "January", "February", "March", "April",
        "May", "June", "July", "August",
        "September", "October", "November", "December",
      ]);
    });

  });

  describe("formatDateForPicker", () => {
    it("returns empty string for nullish input", () => {
      expect(formatDateForPicker(null)).toBe("");
      expect(formatDateForPicker(undefined)).toBe("");
    });

    it("returns empty string for invalid date strings", () => {
      expect(formatDateForPicker("not-a-date")).toBe("");
      expect(formatDateForPicker("")).toBe("");
    });

    it("formats a valid ISO date to YYYY-MM-DD", () => {
      expect(formatDateForPicker("2024-06-15T10:30:00Z")).toBe("2024-06-15");
    });

    it("formats a date with timezone offset", () => {
      expect(formatDateForPicker("2024-03-20T14:30:00+05:30")).toBe("2024-03-20");
    });
  });
});