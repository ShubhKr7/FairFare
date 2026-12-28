import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import SharedTransactionBanner from "../../../../src/components/public-profile/SharedTransactionBanner";
import React from "react";

describe("SharedTransactionBanner", () => {
  it("should not render when conditions are not met", () => {
    const { container } = render(
      <SharedTransactionBanner
        fromTransactions={false}
        isFriend={false}
        currentUserId="me"
        userId="other"
        username="user"
      />
    );
    expect(container.firstChild).toBeNull();
  });

  it("should render when conditions are met", () => {
    render(
      <SharedTransactionBanner
        fromTransactions={true}
        isFriend={false}
        currentUserId="me"
        userId="other"
        username="testuser"
      />
    );
    expect(screen.getByText(/You opened a shared transaction link/i)).toBeInTheDocument();
    expect(screen.getByText(/testuser/i)).toBeInTheDocument();
  });

  it("should not render if user is viewing their own profile", () => {
    const { container } = render(
      <SharedTransactionBanner
        fromTransactions={true}
        isFriend={false}
        currentUserId="me"
        userId="me"
        username="me"
      />
    );
    expect(container.firstChild).toBeNull();
  });
});
