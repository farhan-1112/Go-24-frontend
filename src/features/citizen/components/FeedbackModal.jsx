import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { Star, AlertCircle } from "lucide-react";
import { Modal } from "../../../components/ui/Modal";
import { Button } from "../../../components/ui/Button";

export function FeedbackModal({ isOpen, onClose, trackingId: _trackingId, onFeedbackSubmitted }) {
  const { t } = useTranslation();
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (rating < 1 || rating > 5) return;

    setSubmitting(true);
    setError(null);

    try {
      await onFeedbackSubmitted({ rating, comment: comment.trim() });
      onClose();
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || "Failed to submit feedback");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t("citizen.feedback.modal_title", "Rate Grievance Resolution")}
      maxWidth="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-xs text-slate-600">
          {t(
            "citizen.feedback.prompt",
            "Please rate how satisfied you are with the resolution of this issue. Submitting feedback will formally close the complaint."
          )}
        </p>

        {/* Star Rating Picker */}
        <div className="flex flex-col items-center justify-center py-3 bg-slate-50 rounded-xl border border-slate-100">
          <div className="flex items-center space-x-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                onMouseEnter={() => setHoverRating(star)}
                onMouseLeave={() => setHoverRating(0)}
                className="p-1 text-slate-300 hover:scale-110 transition-transform focus:outline-none"
              >
                <Star
                  className={`w-8 h-8 ${
                    (hoverRating || rating) >= star
                      ? "fill-amber-400 text-amber-400"
                      : "text-slate-300"
                  }`}
                />
              </button>
            ))}
          </div>
          <span className="text-xs font-semibold text-slate-700 mt-2">
            {rating === 5 && t("citizen.feedback.star_5", "5 Stars - Excellent resolution")}
            {rating === 4 && t("citizen.feedback.star_4", "4 Stars - Good work")}
            {rating === 3 && t("citizen.feedback.star_3", "3 Stars - Satisfactory")}
            {rating === 2 && t("citizen.feedback.star_2", "2 Stars - Poor quality")}
            {rating === 1 && t("citizen.feedback.star_1", "1 Star - Very unsatisfied")}
          </span>
        </div>

        {/* Optional Comment */}
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            {t("citizen.feedback.comment_label", "Comments or remarks (Optional)")}
          </label>
          <textarea
            rows={3}
            maxLength={500}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder={t(
              "citizen.feedback.comment_placeholder",
              "e.g. The asphalt is level and debris has been cleared completely..."
            )}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <div className="text-[10px] text-slate-400 text-right mt-0.5">
            {comment.length}/500 {t("citizen.feedback.chars", "characters")}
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
          <Button type="submit" size="sm" disabled={submitting}>
            {submitting ? t("common.submitting", "Submitting...") : t("citizen.feedback.submit_btn", "Submit & Close")}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
