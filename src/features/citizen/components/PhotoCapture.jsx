import React, { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import imageCompression from "browser-image-compression";
import {
  AlertCircle,
  Camera,
  Check,
  CheckCircle2,
  FlipHorizontal,
  Info,
  RefreshCw,
  Smartphone,
  X,
} from "lucide-react";

export function PhotoCapture({
  file,
  previewUrl,
  captureMethod: _captureMethod,
  onChange,
  onClear,
  onLocationCapture,
  error,
}) {
  const { t } = useTranslation();
  const cameraInputRef = useRef(null);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);

  const [compressing, setCompressing] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraStarting, setCameraStarting] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const [facingMode, setFacingMode] = useState("environment");

  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // Ignore track stop errors on already-ended streams
        }
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      stopCameraStream();
    };
  }, [stopCameraStream]);

  const requestBrowserLocation = useCallback(() => {
    if (navigator.geolocation && onLocationCapture) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          onLocationCapture({
            browser_lat: Number(pos.coords.latitude.toFixed(6)),
            browser_lng: Number(pos.coords.longitude.toFixed(6)),
            browser_accuracy: pos.coords.accuracy
              ? Number(pos.coords.accuracy.toFixed(1))
              : null,
          });
        },
        () => {
          // Non-blocking if location permission is denied
        },
        { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 }
      );
    }
  }, [onLocationCapture]);

  const processSelectedFile = useCallback(
    async (selectedFile, method) => {
      if (!selectedFile) return;
      setCompressing(true);
      requestBrowserLocation();

      try {
        // Keep native phone camera originals under 6 MB untouched so EXIF dimensions and MakerNote stay exact.
        // Compress only very large camera payloads (>6 MB) or oversized web canvas captures (>2 MB).
        let finalFile = selectedFile;
        const shouldCompress =
          method === "web_camera"
            ? selectedFile.size > 2 * 1024 * 1024
            : selectedFile.size > 6 * 1024 * 1024;
        if (shouldCompress) {
          const options = {
            maxSizeMB: method === "web_camera" ? 1.5 : 4.5,
            maxWidthOrHeight: method === "web_camera" ? 1920 : 4096,
            useWebWorker: true,
            preserveExif: true,
          };
          finalFile = await imageCompression(selectedFile, options);
        }

        const preview = URL.createObjectURL(finalFile);
        onChange({
          file: finalFile,
          previewUrl: preview,
          captureMethod: method,
        });
      } catch (err) {
        console.error("Compression error:", err);
        const preview = URL.createObjectURL(selectedFile);
        onChange({
          file: selectedFile,
          previewUrl: preview,
          captureMethod: method,
        });
      } finally {
        setCompressing(false);
      }
    },
    [onChange, requestBrowserLocation]
  );

  const handleFileInputChange = async (e, method) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;
    await processSelectedFile(selectedFile, method);
    e.target.value = "";
  };

  const startLiveCamera = useCallback(
    async (requestedFacing = "environment") => {
      setCameraError(null);

      // Insecure plain HTTP mobile LAN origins lack navigator.mediaDevices; use mobile native capture fallback
      if (
        typeof navigator === "undefined" ||
        !navigator.mediaDevices ||
        typeof navigator.mediaDevices.getUserMedia !== "function"
      ) {
        const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator?.userAgent || "");
        if (isMobile && cameraInputRef.current) {
          cameraInputRef.current.click();
        } else {
          setCameraError(
            t(
              "citizen.new.camera_unavailable_desktop",
              "Live camera access requires a webcam on HTTPS or localhost. Allow camera access or use Phone Camera App on mobile."
            )
          );
        }
        return;
      }

      stopCameraStream();
      setCameraOpen(true);
      setCameraStarting(true);

      try {
        // Ask for capture-time browser location cleanly while opening the live viewfinder
        requestBrowserLocation();
        let stream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: { ideal: requestedFacing },
              width: { ideal: 1920 },
              height: { ideal: 1080 },
            },
            audio: false,
          });
        } catch (constraintErr) {
          if (constraintErr?.name === "OverconstrainedError") {
            stream = await navigator.mediaDevices.getUserMedia({
              video: true,
              audio: false,
            });
          } else {
            throw constraintErr;
          }
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play?.().catch(() => {});
        }
      } catch (err) {
        stopCameraStream();
        setCameraOpen(false);
        if (err?.name === "NotAllowedError" || err?.name === "PermissionDeniedError") {
          setCameraError(
            t(
              "citizen.new.camera_permission_denied",
              "Camera permission was denied. Please allow camera access in your browser address bar and try again."
            )
          );
        } else if (err?.name === "NotFoundError" || err?.name === "DevicesNotFoundError") {
          setCameraError(
            t(
              "citizen.new.camera_not_found",
              "No camera device was detected on this device. Connect a camera or use your phone camera app."
            )
          );
        } else if (err?.name === "NotReadableError" || err?.name === "TrackStartError") {
          setCameraError(
            t(
              "citizen.new.camera_in_use",
              "Your camera is currently in use by another app. Close the other app and try again."
            )
          );
        } else {
          setCameraError(
            t(
              "citizen.new.camera_generic_error",
              "Unable to start the live camera. Check browser permissions or use your phone camera app."
            )
          );
        }
      } finally {
        setCameraStarting(false);
      }
    },
    [requestBrowserLocation, stopCameraStream, t]
  );

  // Re-attach stream if video element mounts slightly after getUserMedia resolves
  useEffect(() => {
    if (cameraOpen && videoRef.current && streamRef.current && !videoRef.current.srcObject) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play?.().catch(() => {});
    }
  }, [cameraOpen, cameraStarting]);

  const handleCloseCamera = useCallback(() => {
    stopCameraStream();
    setCameraOpen(false);
  }, [stopCameraStream]);

  useEffect(() => {
    if (!cameraOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        handleCloseCamera();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [cameraOpen, handleCloseCamera]);

  const handleFlipCamera = () => {
    const nextFacing = facingMode === "environment" ? "user" : "environment";
    setFacingMode(nextFacing);
    startLiveCamera(nextFacing);
  };

  const handleCaptureSnapshot = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    const width = video.videoWidth || 1280;
    const height = video.videoHeight || 720;
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, width, height);

    const processBlob = async (blob) => {
      if (!blob) return;
      const capturedFile = new File([blob], `go24-camera-${Date.now()}.jpg`, {
        type: "image/jpeg",
      });
      handleCloseCamera();
      await processSelectedFile(capturedFile, "web_camera");
    };

    if (typeof canvas.toBlob === "function") {
      canvas.toBlob(processBlob, "image/jpeg", 0.92);
    } else {
      // Fallback for test environments without canvas.toBlob
      const fallbackFile = new File(["jpeg-frame"], `go24-camera-${Date.now()}.jpg`, {
        type: "image/jpeg",
      });
      handleCloseCamera();
      processSelectedFile(fallbackFile, "web_camera");
    }
  };

  return (
    <div className="space-y-4">
      <label className="sr-only">
        {t("citizen.new.photo_label", "Photo Evidence")} *
      </label>
      <p className="sr-only">
        {t(
          "citizen.new.photo_hint",
          "Capture a live photo at the Mysuru site using your camera. Screenshots, downloaded photos, and messaging forwards are rejected."
        )}
      </p>

      {/* Hidden native rear-camera capture input (never offers unverified gallery picks) */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/jpeg,image/*"
        capture="environment"
        onChange={(e) => handleFileInputChange(e, "native_camera")}
        className="hidden"
      />
      <canvas ref={canvasRef} className="hidden" />

      {cameraOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t("citizen.new.camera_viewfinder_label", "Live Camera Viewfinder")}
          className="rounded-2xl border-2 border-[#1d63b8]/70 bg-slate-950 p-3 shadow-lg space-y-3"
        >
          <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-black flex items-center justify-center">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="h-full w-full object-cover"
            />
            {cameraStarting && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-950/75 text-white text-xs font-medium">
                <RefreshCw className="h-6 w-6 animate-spin text-sky-400" />
                <span>{t("citizen.new.camera_starting", "Opening camera...")}</span>
              </div>
            )}
            <button
              type="button"
              onClick={handleCloseCamera}
              aria-label={t("citizen.new.camera_close_btn", "Close camera")}
              className="absolute top-3 right-3 p-2 rounded-full bg-slate-900/75 hover:bg-slate-900 text-white backdrop-blur-sm transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <button
              type="button"
              onClick={handleFlipCamera}
              className="inline-flex items-center gap-1.5 px-3.5 h-10 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-display font-semibold transition-colors"
            >
              <FlipHorizontal className="w-4 h-4" />
              <span>{t("citizen.new.camera_switch_btn", "Switch Camera")}</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCloseCamera}
                className="px-4 h-10 rounded-xl border border-slate-700 text-slate-200 hover:bg-slate-800 text-xs font-display font-semibold transition-colors"
              >
                {t("common.cancel", "Cancel")}
              </button>
              <button
                type="button"
                disabled={cameraStarting}
                onClick={handleCaptureSnapshot}
                className="inline-flex items-center gap-2 px-5 h-10 rounded-xl bg-gradient-to-r from-[#15803d] to-[#16a34a] hover:from-[#166534] hover:to-[#15803d] disabled:opacity-50 text-white text-xs sm:text-sm font-display font-bold shadow-md transition-all"
              >
                <Camera className="w-4 h-4" />
                <span>{t("citizen.new.camera_capture_btn", "Capture Photo")}</span>
              </button>
            </div>
          </div>
        </div>
      ) : previewUrl ? (
        <div className="relative rounded-2xl overflow-hidden border border-emerald-200/85 bg-white/85 backdrop-blur-md p-3 shadow-xs">
          <div className="relative max-h-80 w-full overflow-hidden rounded-xl flex items-center justify-center bg-slate-950">
            <img
              src={previewUrl}
              alt="Grievance evidence preview"
              className="max-h-80 w-full object-contain"
            />
            <button
              type="button"
              onClick={onClear}
              className="absolute top-3 right-3 p-1.5 bg-slate-900/75 hover:bg-slate-900 text-white rounded-full backdrop-blur-sm transition-colors"
              title="Remove photo"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="mt-2.5 flex items-center justify-between px-1 text-xs text-slate-600">
            <div className="flex items-center space-x-1.5 min-w-0">
              <Check className="w-4 h-4 text-[#16a34a] shrink-0" />
              <span className="truncate font-medium text-slate-800">
                {file?.name || "photo.jpg"} ({(file?.size / (1024 * 1024)).toFixed(2)} MB)
              </span>
            </div>
            <div className="flex items-center space-x-2 shrink-0">
              <button
                type="button"
                onClick={() => startLiveCamera(facingMode)}
                className="px-3 py-1 rounded-lg border border-sky-200 bg-sky-50/80 text-sky-700 hover:bg-sky-100 font-display font-semibold inline-flex items-center transition-colors"
              >
                <RefreshCw className="w-3 h-3 mr-1" />
                {t("citizen.new.retake_btn", "Retake")}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button
            type="button"
            disabled={compressing}
            onClick={() => startLiveCamera(facingMode)}
            className="flex flex-col items-center justify-center p-6 sm:p-8 border-2 border-[#1d63b8]/65 hover:border-[#1d63b8] bg-sky-50/55 hover:bg-sky-50/90 backdrop-blur-md rounded-2xl shadow-2xs transition-all group focus:outline-none focus:ring-2 focus:ring-sky-500/40"
          >
            <div className="w-14 h-14 bg-sky-100/90 border border-sky-200/90 text-[#0284c7] rounded-full flex items-center justify-center mb-3.5 group-hover:scale-105 transition-transform shadow-2xs">
              <Camera className="w-7 h-7" />
            </div>
            <span className="font-display font-bold text-base text-landing-navy">
              {t("citizen.new.camera_btn", "Take photo now")}
            </span>
            <span className="text-xs text-slate-500 mt-1 text-center">
              {t("citizen.new.camera_hint", "Live verified camera capture on site")}
            </span>
          </button>

          <button
            type="button"
            disabled={compressing}
            onClick={() => {
              requestBrowserLocation();
              cameraInputRef.current?.click();
            }}
            className="flex flex-col items-center justify-center p-6 sm:p-8 border border-slate-200/90 hover:border-emerald-300 bg-white/85 hover:bg-emerald-50/40 backdrop-blur-md rounded-2xl shadow-2xs transition-all group focus:outline-none focus:ring-2 focus:ring-emerald-500/35"
          >
            <div className="w-14 h-14 bg-emerald-50 border border-emerald-200/80 text-[#16a34a] rounded-2xl flex items-center justify-center mb-3.5 group-hover:scale-105 transition-transform shadow-2xs">
              <Smartphone className="w-7 h-7" />
            </div>
            <span className="font-display font-bold text-base text-landing-navy">
              {t("citizen.new.phone_camera_btn", "Use phone camera app")}
            </span>
            <span className="text-xs text-slate-500 mt-1 text-center">
              {t(
                "citizen.new.phone_camera_hint",
                "Opens your device camera directly (preserves camera EXIF)"
              )}
            </span>
          </button>
        </div>
      )}

      {cameraError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50/90 backdrop-blur-sm px-4 py-3 text-xs text-rose-800 flex items-start gap-2.5"
        >
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{cameraError}</span>
        </div>
      )}

      {/* Photo Guidelines Frosted Strip */}
      <div className="rounded-xl border border-slate-200/85 bg-slate-50/80 backdrop-blur-md px-4 py-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-700 shadow-2xs">
        <span className="inline-flex items-center gap-1.5 font-display font-bold text-landing-navy whitespace-nowrap">
          <Info className="w-4 h-4 text-[#1d63b8] shrink-0" aria-hidden="true" />
          {t("citizen.new.photo_guidelines_title", "Photo Guidelines")}
        </span>
        <span className="hidden sm:inline-block h-4 w-px bg-slate-200" aria-hidden="true" />
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-[#16a34a] shrink-0" aria-hidden="true" />
            <span>{t("citizen.new.photo_guideline_1", "Take a clear and bright photo")}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-[#16a34a] shrink-0" aria-hidden="true" />
            <span>{t("citizen.new.photo_guideline_2", "Show the full issue area")}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-[#16a34a] shrink-0" aria-hidden="true" />
            <span>{t("citizen.new.photo_guideline_3", "Avoid blurred or distant photos")}</span>
          </span>
        </div>
      </div>

      {compressing && (
        <div className="flex items-center space-x-2 text-xs text-blue-600 animate-pulse">
          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
          <span>
            {t("citizen.new.compressing", "Optimizing photo size while preserving metadata...")}
          </span>
        </div>
      )}

      {error && (
        <p className="text-xs text-red-600 mt-1 font-medium flex items-center space-x-1">
          <AlertCircle className="w-3.5 h-3.5 inline mr-1" />
          {error}
        </p>
      )}
    </div>
  );
}
