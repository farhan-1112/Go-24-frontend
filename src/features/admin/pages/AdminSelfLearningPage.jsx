import React, { useCallback, useEffect, useState } from "react";
import { Sparkles, Check, X, RotateCcw, RefreshCw, AlertTriangle, Play, Layers } from "lucide-react";
import { adminApi } from "../../../api/adminApi";
import { AdminNav } from "../components/AdminNav";

export function AdminSelfLearningPage() {
  const [dashboard, setDashboard] = useState(null);
  const [feedbackItems, setFeedbackItems] = useState([]);
  const [activeQueue, setActiveQueue] = useState([]);
  const [models, setModels] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [fbFilter, setFbFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [actionMsg, setActionMsg] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);

  const loadAll = useCallback(async (statusFilter = "") => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [d, fb, al, m, j] = await Promise.all([
        adminApi.getAiDashboard(),
        adminApi.listAiFeedback(statusFilter ? { verification_status: statusFilter } : {}),
        adminApi.getActiveLearningQueue(15),
        adminApi.listAiModels(),
        adminApi.listAiJobs(),
      ]);
      setDashboard(d);
      setFeedbackItems(fb.items || []);
      setActiveQueue(al.items || []);
      setModels(m.items || []);
      setJobs(j.items || []);
    } catch (err) {
      setErrorMsg(err?.message || "Failed to load self-learning AI dashboard.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll(fbFilter);
  }, [loadAll, fbFilter]);

  const handleVerify = async (feedbackId, decision) => {
    setActionMsg(null);
    setErrorMsg(null);
    try {
      await adminApi.verifyAiFeedback(feedbackId, decision);
      setActionMsg(`Feedback ${feedbackId} marked as ${decision}.`);
      await loadAll();
    } catch (err) {
      setErrorMsg(err?.message || "Failed to update feedback.");
    }
  };

  const handleRetrain = async (force = false) => {
    setActionMsg(null);
    setErrorMsg(null);
    try {
      const job = await adminApi.triggerAiRetrain(force);
      setActionMsg(`Retraining job ${job.job_id}: ${job.status}.`);
      await loadAll();
    } catch (err) {
      setErrorMsg(err?.message || "Retraining failed.");
    }
  };

  const handlePromote = async (modelVersion) => {
    setActionMsg(null);
    setErrorMsg(null);
    try {
      await adminApi.promoteAiModel(modelVersion, "Approved via Admin Self-Learning Dashboard");
      setActionMsg(`Promoted ${modelVersion} to production.`);
      await loadAll();
    } catch (err) {
      setErrorMsg(err?.message || `Promotion gate refused ${modelVersion}.`);
    }
  };

  const handleRollback = async () => {
    setActionMsg(null);
    setErrorMsg(null);
    try {
      const res = await adminApi.rollbackAiModel("Manual rollback via Admin Dashboard");
      setActionMsg(`Rolled back production to ${res.restored?.model_version}.`);
      await loadAll();
    } catch (err) {
      setErrorMsg(err?.message || "No previous model available for rollback.");
    }
  };

  const fc = dashboard?.feedback_counts || {};

  return (
    <div className="min-h-screen bg-slate-50">
      <AdminNav />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <Sparkles className="w-6 h-6 text-purple-600" />
              Self-Learning AI Vision Triage
            </h1>
            <p className="text-sm text-slate-600 mt-0.5">
              Officer feedback trust queue, active learning, controlled retraining, and gated model registry.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void handleRetrain(false)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
            >
              <Play className="w-3.5 h-3.5" /> Run Retrain Check
            </button>
            <button
              type="button"
              onClick={() => void handleRollback()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-100"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Rollback
            </button>
            <button
              type="button"
              onClick={() => void loadAll()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-100"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
            </button>
          </div>
        </div>

        {actionMsg && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium">
            {actionMsg}
          </div>
        )}
        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm font-medium flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" /> {errorMsg}
          </div>
        )}

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="text-xs text-slate-500 font-medium">Total AI Predictions</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">{dashboard?.total_ai_predictions ?? "—"}</div>
            <div className="text-[11px] text-slate-500 mt-1">
              Prod: {dashboard?.production_model?.model_version || "—"}
            </div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="text-xs text-slate-500 font-medium">Officer Corrections</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">{dashboard?.total_officer_corrections ?? "—"}</div>
            <div className="text-[11px] text-slate-500 mt-1">
              Agreement: {dashboard?.officer_agreement_rate != null ? `${Math.round(dashboard.officer_agreement_rate * 100)}%` : "—"} (not true acc)
            </div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="text-xs text-slate-500 font-medium">Garbage→Road Confusion</div>
            <div className="text-2xl font-bold text-rose-700 mt-1">
              {dashboard ? `${Math.round((dashboard.road_vs_garbage_confusion_rate || 0) * 100)}%` : "—"}
            </div>
            <div className="text-[11px] text-slate-500 mt-1">From officer feedback</div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="text-xs text-slate-500 font-medium">Training Queue</div>
            <div className="text-2xl font-bold text-emerald-700 mt-1">{fc.approved_ready_for_training ?? 0}</div>
            <div className="text-[11px] text-slate-500 mt-1">
              Pending: {fc.pending ?? 0} · Conflict: {fc.conflicting ?? 0} · Used: {fc.used_for_training ?? 0}
            </div>
          </div>
        </div>

        {/* Model Registry */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Layers className="w-4 h-4 text-blue-600" /> Model Registry & Deployment Gates
          </h2>
          <div className="overflow-x-auto">
            <table className="min-w-full text-xs">
              <thead className="bg-slate-50 text-slate-600 uppercase">
                <tr>
                  <th className="px-3 py-2 text-left">Version</th>
                  <th className="px-3 py-2 text-left">Status</th>
                  <th className="px-3 py-2 text-right">Acc</th>
                  <th className="px-3 py-2 text-right">Macro-F1</th>
                  <th className="px-3 py-2 text-right">G→R FCR</th>
                  <th className="px-3 py-2 text-right">p95 ms</th>
                  <th className="px-3 py-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {models.map((m) => (
                  <tr key={m.model_version}>
                    <td className="px-3 py-2 font-mono font-semibold text-slate-800">{m.model_version}</td>
                    <td className="px-3 py-2">
                      <span
                        className={`px-2 py-0.5 rounded-full font-semibold ${
                          m.status === "production"
                            ? "bg-emerald-100 text-emerald-800"
                            : m.status === "previous_production"
                            ? "bg-amber-100 text-amber-800"
                            : m.status === "rejected"
                            ? "bg-rose-100 text-rose-800"
                            : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {m.status}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-right">{m.test_metrics?.accuracy ?? "—"}</td>
                    <td className="px-3 py-2 text-right">{m.test_metrics?.macro_f1 ?? "—"}</td>
                    <td className="px-3 py-2 text-right">{m.test_metrics?.garbage_to_road_fcr ?? "—"}</td>
                    <td className="px-3 py-2 text-right">{m.test_metrics?.p95_latency_ms ?? "—"}</td>
                    <td className="px-3 py-2 text-right">
                      {m.status !== "production" && (
                        <button
                          type="button"
                          onClick={() => void handlePromote(m.model_version)}
                          className="px-2.5 py-1 rounded bg-blue-600 text-white font-semibold hover:bg-blue-700"
                        >
                          Promote
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Feedback Review Queue & Active Learning */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Officer Feedback Queue</h2>
              <select
                value={fbFilter}
                onChange={(e) => {
                  setFbFilter(e.target.value);
                  void loadAll(e.target.value);
                }}
                className="text-xs border border-slate-300 rounded-lg px-2 py-1"
              >
                <option value="">All statuses</option>
                <option value="pending">Pending</option>
                <option value="conflicting">Conflicting</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
            {feedbackItems.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">No feedback records matching filter.</p>
            ) : (
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {feedbackItems.map((fb) => (
                  <div key={fb.feedback_id} className="p-3 rounded-lg border border-slate-200 text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-semibold">{fb.tracking_id}</span>
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold capitalize">
                        {fb.verification_status}
                      </span>
                    </div>
                    <div className="text-slate-700">
                      AI: <strong>{fb.original_ai_category || "none"}</strong> → Officer:{" "}
                      <strong>{fb.corrected_category}</strong>
                      {fb.corrected_severity ? ` (${fb.corrected_severity})` : ""}
                    </div>
                    {fb.officer_notes && <div className="text-slate-500 italic">&ldquo;{fb.officer_notes}&rdquo;</div>}
                    {(fb.verification_status === "pending" || fb.verification_status === "conflicting") && (
                      <div className="flex gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => void handleVerify(fb.feedback_id, "approved")}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded bg-emerald-600 text-white font-semibold"
                        >
                          <Check className="w-3 h-3" /> Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleVerify(fb.feedback_id, "rejected")}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded bg-rose-600 text-white font-semibold"
                        >
                          <X className="w-3 h-3" /> Reject
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
            <h2 className="text-base font-bold text-slate-900">Active Learning Review Priority</h2>
            {activeQueue.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">No uncertain or ambiguous predictions queued.</p>
            ) : (
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {activeQueue.map((item) => (
                  <div key={item.tracking_id} className="p-3 rounded-lg border border-slate-200 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-semibold">{item.tracking_id}</span>
                      <span className="font-semibold text-purple-700">Score {item.priority_score}</span>
                    </div>
                    <div className="text-slate-600 mt-0.5">
                      Pred: <strong>{item.predicted_category}</strong> ({Math.round((item.predicted_confidence || 0) * 100)}%) ·
                      Reasons: {(item.reasons || []).join(", ")}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Training Job Logs */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
          <h2 className="text-base font-bold text-slate-900">Controlled Retraining Job History</h2>
          {jobs.length === 0 ? (
            <p className="text-xs text-slate-500">No retraining jobs executed yet.</p>
          ) : (
            <div className="space-y-2 text-xs">
              {jobs.map((j) => (
                <div key={j.job_id} className="p-3 rounded-lg border border-slate-200">
                  <div className="flex justify-between font-semibold">
                    <span className="font-mono">{j.job_id} ({j.dataset_version})</span>
                    <span className="capitalize">{j.status}</span>
                  </div>
                  <div className="text-slate-600 mt-1">{(j.logs || []).join(" · ")}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
