import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { CivicAssistantWidget } from "../src/components/assistant/CivicAssistantWidget";
import { assistantApi } from "../src/api/assistantApi";

vi.mock("../src/api/assistantApi", () => ({
  assistantApi: {
    getStatus: vi.fn(),
    chat: vi.fn(),
  },
}));

describe("CivicAssistantWidget", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("opens, minimizes, reopens, closes, and switches EN/Kannada", () => {
    render(
      <MemoryRouter>
        <CivicAssistantWidget />
      </MemoryRouter>
    );

    const trigger = screen.getByRole("button", { name: /Ask Go-24/i });
    expect(trigger).toBeInTheDocument();

    fireEvent.click(trigger);
    expect(screen.getByRole("dialog", { name: /Go-24 Civic Assistant/i })).toBeInTheDocument();

    // Switch to Kannada
    fireEvent.click(screen.getByRole("button", { name: "ಕನ್ನಡ" }));
    expect(screen.getByRole("dialog", { name: /Go-24 ನಾಗರಿಕ ಸಹಾಯಕ/i })).toBeInTheDocument();

    // Minimize & reopen
    fireEvent.click(screen.getByRole("button", { name: /Minimize assistant/i }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Go-24 ಕೇಳಿ/i }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    // Close
    fireEvent.click(screen.getByRole("button", { name: /Close assistant/i }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("sends a question, displays reply + safe internal links, supports error retry & clear", async () => {
    assistantApi.chat
      .mockRejectedValueOnce(new Error("Network down"))
      .mockResolvedValueOnce({
        status: "ok",
        language: "en",
        reply: "Use the Report Issue page to lodge a pothole complaint.",
        links: [{ label: "Report Issue", href: "/citizen/complaints/new" }],
      });

    render(
      <MemoryRouter>
        <CivicAssistantWidget />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole("button", { name: /Ask Go-24/i }));
    fireEvent.click(screen.getByRole("button", { name: /How do I report a pothole\?/i }));

    await waitFor(() => {
      expect(screen.getByText(/Network down/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /Retry/i }));
    await waitFor(() => {
      expect(screen.getByText(/Use the Report Issue page/i)).toBeInTheDocument();
    });
    expect(screen.getByRole("link", { name: /Report Issue/i })).toHaveAttribute(
      "href",
      "/citizen/complaints/new"
    );

    fireEvent.click(screen.getByRole("button", { name: /Clear chat/i }));
    expect(screen.queryByText(/Use the Report Issue page/i)).not.toBeInTheDocument();
  });
});
