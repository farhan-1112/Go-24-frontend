import React, { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Camera, CheckCircle2, AlertCircle } from "lucide-react";
import { Modal } from "../../../components/ui/Modal";
import { Button } from "../../../components/ui/Button";

const TARGET_STATUS_OPTIONS = [
  { value: "under_review", labelKey: "status.under_review", fallback: "Under Review" },
  { value: "in_progress", labelKey: "status.in_progress", fallback: "In Progress" },
  { value: "resolved", labelKey: "status.resolved", fallback: "Resolved" },
  { value: "reopened", labelKey: "status.reopened", fallback: "Reopened" },
  { value: "closed", labelKey: "status.closed", fallback: "Closed" },
  { value: "rejected", labelKey: "status.rejected", fallback: "Rejected" },
];

const WORKFLOW_EDGES = {
  submitted: ["under_review", "rejected"],
  under_review: ["in_progress", "rejected"],
  in_progress: ["resolved", "reopened", "rejected"],
  resolved: ["closed", "reopened"],
  reopened: ["under_review", "in_progress", "rejected"],
  closed: ["reopened"],
  rejected: ["reopened"],
};

const DEFAULT_NEXT_BY_STATUS = {
  submitted: "under_review",
  under_review: "in_progress",
  in_progress: "resolved",
  resolved: "closed",
  reopened: "under_review",
  closed: "reopened",
  rejected: "reopened",
};

function resolveTransitionPath(startStatus, targetStatus) {
  if (!startStatus || !targetStatus || startStatus === targetStatus) return [];
  const queue = [[startStatus, []]];
  const visited = new Set([startStatus]);

  while (queue.length > 0) {
    const [node, path] = queue.shift();
    for (const next of WORKFLOW_EDGES[node] || []) {
      const nextPath = [...path, next];
      if (next === targetStatus) return nextPath;
      if (!visited.has(next)) {
        visited.add(next);
        queue.push([next, nextPath]);
      }
    }
  }
  return [targetStatus];
}

export function OfficerStatusModal({
  isOpen,
  onClose,
  complaint,
  onUpdateStatus,
  onUploadAfterPhoto,
  isLoading,
}) {
  const { t } = useTranslation();
  const currentStatus = complaint?.status || "submitted";

  const availableOptions = useMemo(
    () => TARGET_STATUS_OPTIONS.filter((opt) => opt.value !== currentStatus),
    [currentStatus]
  );

  const defaultTarget =
    DEFAULT_NEXT_BY_STATUS[currentStatus] &&
    DEFAULT_NEXT_BY_STATUS[currentStatus] !== currentStatus
      ? DEFAULT_NEXT_BY_STATUS[currentStatus]
      : availableOptions[0]?.value || "";

  const [toStatus, setToStatus] = useState(defaultTarget);
  const [note, setNote] = useState("");
  const [afterPhotoFile, setAfterPhotoFile] = useState(null);
  const [afterPhotoPreview, setAfterPhotoPreview] = useState(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [isStepping, setIsStepping] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setToStatus(defaultTarget);
      setNote("");
      setAfterPhotoFile(null);
      setAfterPhotoPreview(null);
      setErrorMessage("");
    }
  }, [isOpen, defaultTarget]);

  const transitionPath = useMemo(
    () => resolveTransitionPath(currentStatus, toStatus),
    [currentStatus, toStatus]
  );

  const needsResolutionProof =
    toStatus === "resolved" || transitionPath.includes("resolved");

  const handleStatusChange = (e) => {
    setToStatus(e.target.value);
    setErrorMessage("");
  };

  const handlePhotoSelect = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        setErrorMessage(t("officer.modal.photo_too_large", "Photo exceeds 10MB limit"));
        return;
      }
      setAfterPhotoFile(file);
      setAfterPhotoPreview(URL.createObjectURL(file));
      setErrorMessage("");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");

    if (!toStatus) {
      setErrorMessage(t("officer.modal.target_required", "Please select a target status"));
      return;
    }

    if (toStatus === "rejected" && !note.trim()) {
      setErrorMessage(
        t("officer.modal.reject_note_required", "A reason note is required when rejecting a report")
      );
      return;
    }

    if (needsResolutionProof && !complaint?.after_photo_url && !afterPhotoFile) {
      setErrorMessage(
        t(
          "officer.modal.after_photo_required",
          "Proof resolution photo is required to mark resolved"
        )
      );
      return;
    }

    const steps = transitionPath.length > 0 ? transitionPath : [toStatus];
    setIsStepping(true);

    try {
      // Upload resolution proof before entering resolved stage
      if (needsResolutionProof && afterPhotoFile) {
        await onUploadAfterPhoto(complaint.tracking_id, afterPhotoFile);
      }

      let stepFrom = currentStatus;
      for (let i = 0; i < steps.length; i += 1) {
        const stepTo = steps[i];
        const isFinalStep = i === steps.length - 1;
        const stepNote = isFinalStep
          ? note.trim()
          : note.trim() || `Advanced status from ${stepFrom} toward ${toStatus}`;

        await onUpdateStatus({
          tracking_id: complaint.tracking_id,
          from_status: stepFrom,
          to_status: stepTo,
          note: stepNote,
        });
        stepFrom = stepTo;
      }

      onClose();
    } catch (err) {
      setErrorMessage(
        err?.response?.data?.error?.message || err.message || "Failed to update status"
      );
    } finally {
      setIsStepping(false);
    }
  };

  const busy = Boolean(isLoading || isStepping);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t("officer.modal.title", "Update Complaint Status")}
      maxWidth="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {errorMessage && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
            {t("officer.modal.current_status", "Current Status")}
          </label>
          <div className="text-sm font-semibold text-slate-900 bg-slate-100/90 border border-slate-200/80 px-3 py-2 rounded-xl capitalize">
            {t(`status.${currentStatus}`, currentStatus)}
          </div>
        </div>

        <div>
          <label
            htmlFor="target_status"
            className="block text-xs font-bold text-slate-700 uppercase mb-1"
          >
            {t("officer.modal.target_status", "Target Status")}
          </label>
          <select
            id="target_status"
            value={toStatus}
            onChange={handleStatusChange}
            className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm bg-white focus:ring-2 focus:ring-blue-600 focus:outline-none"
            required
          >
            {availableOptions.map((item) => (
              <option key={item.value} value={item.value}>
                {t(item.labelKey, item.fallback)}
              </option>
            ))}
          </select>

          {transitionPath.length > 1 && (
            <p className="text-[11px] text-slate-500 mt-1.5">
              Workflow path:{" "}
              <span className="font-medium text-slate-700">
                {[currentStatus, ...transitionPath]
                  .map((s) => t(`status.${s}`, s))
                  .join(" → ")}
              </span>
            </p>
          )}
        </div>

        {/* Note Field */}
        <div>
          <label
            htmlFor="status_note"
            className="block text-xs font-bold text-slate-700 uppercase mb-1"
          >
            {t("officer.modal.note", "Officer Note / Explanation")}{" "}
            {toStatus === "rejected" && <span className="text-red-600">*</span>}
          </label>
          <textarea
            id="status_note"
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={
              toStatus === "rejected"
                ? t(
                    "officer.modal.reject_placeholder",
                    "Specify why this grievance is being rejected (mandatory)..."
                  )
                : t("officer.modal.note_placeholder", "Add details about this status update...")
            }
            className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
          />
        </div>

        {/* After-photo upload whenever transition reaches Resolved */}
        {needsResolutionProof && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-900">
              <Camera className="w-4 h-4 text-emerald-700" />
              <span>{t("officer.modal.resolution_proof", "Resolution Proof Photo (Required)")}</span>
            </div>

            {complaint?.after_photo_url && !afterPhotoFile ? (
              <div className="text-xs text-emerald-700 flex items-center gap-1">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>
                  {t("officer.modal.photo_already_uploaded", "Photo already attached to this report")}
                </span>
              </div>
            ) : null}

            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handlePhotoSelect}
              className="text-xs file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-emerald-600 file:text-white hover:file:bg-emerald-700 cursor-pointer"
            />

            {afterPhotoPreview && (
              <div className="mt-2 relative w-24 h-24 rounded-lg overflow-hidden border border-emerald-300">
                <img src={afterPhotoPreview} alt="Preview" className="w-full h-full object-cover" />
              </div>
            )}
          </div>
        )}

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
          <Button type="button" variant="ghost" size="sm" onClick={onClose} disabled={busy}>
            {t("common.cancel", "Cancel")}
          </Button>
          <Button type="submit" variant="primary" size="sm" isLoading={busy}>
            {t("officer.modal.confirm_btn", "Confirm Status Update")}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
