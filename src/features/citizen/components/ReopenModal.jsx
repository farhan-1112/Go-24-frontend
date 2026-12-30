import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { RotateCcw, AlertCircle } from "lucide-react";
import { Modal } from "../../../components/ui/Modal";
import { Button } from "../../../components/ui/Button";

export function ReopenModal({ isOpen, onClose, trackingId: _trackingId, onReopenSubmitted }) {
  const { t } = useTranslation();
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = reason.trim();
    if (trimmed.length < 10) {
      setError(t("citizen.reopen.min_chars", "Please provide a reason of at least 10 characters explaining why the issue is not fixed."));
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      await onReopenSubmitted({ reason: trimmed });
      onClose();
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || "Failed to reopen complaint");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t("citizen.reopen.modal_title", "Reopen Grievance")}
      maxWidth="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-xs text-slate-600">
          {t(
            "citizen.reopen.prompt",
            "If the problem has not been resolved properly or the defect has reappeared, explain the situation below. This will notify the department division."
          )}
        </p>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            {t("citizen.reopen.reason_label", "Reason for Reopening")} <span className="text-red-500">*</span>
          </label>
          <textarea
            required
            rows={4}
            minLength={10}
            maxLength={500}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={t(
              "citizen.reopen.placeholder",
              "e.g. The pothole was only filled with loose gravel and washed away with yesterday's rain..."
            )}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-red-500"
          />
          <div className="flex items-center justify-between text-[10px] text-slate-400 mt-1">
            <span>{t("citizen.reopen.min_hint", "Minimum 10 characters")}</span>
            <span>{reason.length}/500</span>
          </div>
        </div>

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 flex items-center space-x-1.5">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex items-center justify-end space-x-2 pt-2 border-t border-slate-100">
          <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={submitting}>
            {t("common.cancel", "Cancel")}
          </Button>
          <Button
            type="submit"
            size="sm"
            className="bg-orange-600 hover:bg-orange-700 text-white"
            disabled={submitting || reason.trim().length < 10}
          >
            <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
            {submitting ? t("common.submitting", "Submitting...") : t("citizen.reopen.confirm_btn", "Confirm Reopen")}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
