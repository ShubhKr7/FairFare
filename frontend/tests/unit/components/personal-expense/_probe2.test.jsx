// @vitest-environment jsdom
import { describe, it, vi } from "vitest";
import React from "react";
import { render, fireEvent } from "@testing-library/react";

describe("probe number input NaN path", () => {
  it("shows parseFloat edge cases that survive jsdom sanitization", () => {
    const TestInput = ({value, onChange}) => (
      <input
        type="number"
        step="0.01"
        min="0"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="0.00"
      />
    );

    for (const val of ["1e", "0.5.", ".5", "1.2.3"]) {
      const {container} = render(React.createElement(TestInput, {value: val || "12", onChange: vi.fn()}));
      const input = container.querySelector('input');
      input.value = val;
      fireEvent.change(input, { target: { value: val } });
      console.log("value:", JSON.stringify(val), "-> DOM value:", input.value);
    }
  });
});
