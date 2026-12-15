"use client";

import { useState } from "react";
import { Button, Icon, LoadingDots } from "@kryomrag/ui";

import { useAuthUser } from "@/components/auth/auth-user-provider";
import { ApiError, runEval } from "@/lib/api";
import type { EvalMetrics } from "@/lib/types";

export function EvalSettings() {
  const user = useAuthUser();
  const canRun = user?.role === "owner";
  const [metrics, setMetrics] = useState<EvalMetrics | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setLoading(true);
    setError(null);

    try {
      const response = await runEval();

      if ("error" in response) {
        setMetrics(null);
        setError(response.error);
        return;
      }

      setMetrics(response);
    } catch (requestError) {
      setError(
        requestError instanceof ApiError
          ? requestError.message
          : "Backend not running on 8000",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold">Evaluation</h2>
          <p className="mt-0.5 text-[11px] leading-relaxed text-muted">
            Runs the local testset against indexed sources. Results depend on
            what is currently in the knowledge base.
          </p>
        </div>
        <Button
          disabled={!canRun || loading}
          onClick={() => void run()}
          size="sm"
        >
          {loading ? <LoadingDots /> : <Icon name="play" size={14} />}
          Run eval
        </Button>
      </div>

      {!canRun ? (
        <p className="text-[10px] text-subtle">Only the Owner can run eval.</p>
      ) : null}

      {error ? <p className="text-[10px] text-danger">{error}</p> : null}

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Metric label="Recall@5" value={formatPercent(metrics?.["recall@5"])} />
        <Metric
          label="Citation accuracy"
          value={formatPercent(metrics?.citation_accuracy)}
        />
        <Metric
          label="Hallucination rate"
          value={formatPercent(metrics?.hallucination_rate)}
        />
        <Metric
          label="PII leaks"
          value={metrics ? String(metrics.pii_leak_count) : "—"}
        />
      </div>
    </div>
  );
}

function formatPercent(value: number | undefined): string {
  return typeof value === "number" ? `${(value * 100).toFixed(1)}%` : "—";
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border p-3">
      <div className="text-[9px] uppercase tracking-wider text-subtle">
        {label}
      </div>
      <div className="mt-1 text-lg font-semibold tracking-tight">{value}</div>
    </div>
  );
}
