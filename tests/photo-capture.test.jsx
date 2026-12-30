import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PhotoCapture } from "../src/features/citizen/components/PhotoCapture";

describe("PhotoCapture Live Camera & Phone Camera Flow", () => {
  const originalCreateObjectURL = URL.createObjectURL;

  beforeEach(() => {
    URL.createObjectURL = vi.fn(() => "blob:http://localhost/captured-photo");
    HTMLMediaElement.prototype.play = vi.fn().mockResolvedValue(undefined);
    HTMLCanvasElement.prototype.getContext = vi.fn(() => ({
      drawImage: vi.fn(),
    }));
    HTMLCanvasElement.prototype.toBlob = vi.fn((cb) => {
      cb(new Blob(["fake-jpeg"], { type: "image/jpeg" }));
    });
  });

  afterEach(() => {
    URL.createObjectURL = originalCreateObjectURL;
    vi.restoreAllMocks();
  });

  it("opens live WebRTC camera viewfinder, captures snapshot as web_camera, and stops media tracks", async () => {
    const stopSpy = vi.fn();
    const mockStream = { getTracks: () => [{ stop: stopSpy }] };
    const getUserMediaMock = vi.fn().mockResolvedValue(mockStream);

    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: { getUserMedia: getUserMediaMock },
    });

    const onChange = vi.fn();
    render(
      <PhotoCapture
        file={null}
        previewUrl={null}
        captureMethod="web_camera"
        onChange={onChange}
        onClear={vi.fn()}
      />
    );

    expect(screen.queryByRole("button", { name: /Choose from Gallery/i })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Take photo now/i }));

    await waitFor(() => {
      expect(getUserMediaMock).toHaveBeenCalledWith(
        expect.objectContaining({
          audio: false,
          video: expect.objectContaining({ facingMode: { ideal: "environment" } }),
        })
      );
      expect(screen.getByRole("dialog", { name: /Live Camera Viewfinder/i })).toBeInTheDocument();
    });

    // Switch camera flips to user facing and stops prior stream
    fireEvent.click(screen.getByRole("button", { name: /Switch Camera/i }));
    await waitFor(() => {
      expect(stopSpy).toHaveBeenCalled();
      expect(getUserMediaMock).toHaveBeenLastCalledWith(
        expect.objectContaining({
          video: expect.objectContaining({ facingMode: { ideal: "user" } }),
        })
      );
    });

    // Capture Photo emits web_camera File and closes camera cleanly
    fireEvent.click(screen.getByRole("button", { name: /Capture Photo/i }));

    await waitFor(() => {
      expect(onChange).toHaveBeenCalledWith(
        expect.objectContaining({
          captureMethod: "web_camera",
          previewUrl: "blob:http://localhost/captured-photo",
          file: expect.any(File),
        })
      );
      expect(
        screen.queryByRole("dialog", { name: /Live Camera Viewfinder/i })
      ).not.toBeInTheDocument();
    });
  });

  it("shows clear permission alert instead of opening gallery when camera permission is denied", async () => {
    const err = new Error("Permission denied");
    err.name = "NotAllowedError";
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: { getUserMedia: vi.fn().mockRejectedValue(err) },
    });

    const gallerySpy = vi.spyOn(HTMLInputElement.prototype, "click");
    render(
      <PhotoCapture
        file={null}
        previewUrl={null}
        captureMethod="web_camera"
        onChange={vi.fn()}
        onClear={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /Take photo now/i }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(/Camera permission was denied/i);
    });
    expect(gallerySpy).not.toHaveBeenCalled();
  });

  it("exposes native rear camera capture attribute without gallery option", () => {
    const { container } = render(
      <PhotoCapture
        file={null}
        previewUrl={null}
        captureMethod="native_camera"
        onChange={vi.fn()}
        onClear={vi.fn()}
      />
    );
    expect(screen.getByRole("button", { name: /Use phone camera app/i })).toBeInTheDocument();
    const captureInput = container.querySelector('input[type="file"][capture="environment"]');
    expect(captureInput).toBeInTheDocument();
  });
});
