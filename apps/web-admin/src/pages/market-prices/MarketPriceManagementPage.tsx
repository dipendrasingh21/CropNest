import { useCallback, useEffect, useState } from "react";
import type {
  MarketPriceConfigDto,
  MarketPriceCoverageDto,
  MarketPriceDto,
  MarketPriceListResponseDto,
  MarketPriceQueryParams,
  MarketPriceSyncJobDto,
  MarketPriceSyncRejectedRecordDto,
} from "@scs/shared-types";
import {
  cancelMarketPriceSyncJob,
  fetchMarketPrices,
  getActiveMarketPriceSyncJob,
  getMarketPriceConfig,
  getMarketPriceCoverage,
  getMarketPriceSyncJobs,
  getMarketPriceSyncRejectedRecords,
  retryMarketPriceSyncJob,
  syncMarketPricesNow,
  updateMarketPriceConfig,
} from "@/api/client";
import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { LoadingState } from "@/components/LoadingState";
import { useToast } from "@/components/Toast";
import { AdminMetricCard } from "@/components/AdminAnalytics";

const INDIA_STATE_TILES = [
  { name: "Jammu and Kashmir", label: "JK", x: 2, y: 0 },
  { name: "Ladakh", label: "LA", x: 3, y: 0 },
  { name: "Himachal Pradesh", label: "HP", x: 3, y: 1 },
  { name: "Punjab", label: "PB", x: 1, y: 2 },
  { name: "Uttarakhand", label: "UK", x: 4, y: 2 },
  { name: "Arunachal Pradesh", label: "AR", x: 8, y: 2 },
  { name: "Haryana", label: "HR", x: 2, y: 3 },
  { name: "Delhi", label: "DL", x: 3, y: 3 },
  { name: "Uttar Pradesh", label: "UP", x: 4, y: 3 },
  { name: "Sikkim", label: "SK", x: 7, y: 3 },
  { name: "Assam", label: "AS", x: 8, y: 3 },
  { name: "Rajasthan", label: "RJ", x: 1, y: 4 },
  { name: "Bihar", label: "BR", x: 6, y: 4 },
  { name: "Nagaland", label: "NL", x: 9, y: 4 },
  { name: "Gujarat", label: "GJ", x: 0, y: 5 },
  { name: "Madhya Pradesh", label: "MP", x: 3, y: 5 },
  { name: "Jharkhand", label: "JH", x: 6, y: 5 },
  { name: "Manipur", label: "MN", x: 9, y: 5 },
  { name: "Maharashtra", label: "MH", x: 2, y: 6 },
  { name: "Chhattisgarh", label: "CG", x: 5, y: 6 },
  { name: "Mizoram", label: "MZ", x: 9, y: 6 },
  { name: "Goa", label: "GA", x: 2, y: 7 },
  { name: "Telangana", label: "TS", x: 4, y: 7 },
  { name: "West Bengal", label: "WB", x: 7, y: 6 },
  { name: "Tripura", label: "TR", x: 8, y: 7 },
  { name: "Odisha", label: "OD", x: 6, y: 7 },
  { name: "Karnataka", label: "KA", x: 3, y: 8 },
  { name: "Andhra Pradesh", label: "AP", x: 5, y: 8 },
  { name: "Kerala", label: "KL", x: 3, y: 9 },
  { name: "Tamil Nadu", label: "TN", x: 4, y: 9 },
  { name: "Andaman and Nicobar Islands", label: "AN", x: 8, y: 10 },
  { name: "Chandigarh", label: "CH", x: 2, y: 1 },
  { name: "Dadra and Nagar Haveli and Daman and Diu", label: "DN", x: 1, y: 7 },
  { name: "Lakshadweep", label: "LD", x: 2, y: 9 },
  { name: "Puducherry", label: "PY", x: 5, y: 10 },
  { name: "Meghalaya", label: "ML", x: 7, y: 4 },
] as const;

const stateKey = (name: string) => {
  const key = name
    .trim()
    .toLocaleLowerCase()
    .replace(/&/g, "and")
    .replace(/^nct of /, "")
    .replace(/ islands$/, "");
  const aliases: Record<string, string> = {
    orissa: "odisha",
    uttaranchal: "uttarakhand",
    pondicherry: "puducherry",
    "daman and diu": "dadra and nagar haveli and daman and diu",
    "dadra and nagar haveli": "dadra and nagar haveli and daman and diu",
  };
  return aliases[key] ?? key;
};

const coverageColor = (observations: number, maximum: number) => {
  if (observations <= 0 || maximum <= 0) return "#475569";
  const ratio = observations / maximum;
  if (ratio >= 0.9) return "#22c55e";
  if (ratio >= 0.5) return "#3b82f6";
  if (ratio >= 0.1) return "#facc15";
  return "#ef4444";
};

function StateCoverageMap({
  coverage,
  onSelectState,
}: {
  coverage: MarketPriceCoverageDto | null;
  onSelectState: (state: string) => void;
}) {
  const counts = new Map<string, number>();
  (coverage?.stateBreakdown ?? []).forEach((entry) => {
    const key = stateKey(entry.state);
    counts.set(key, (counts.get(key) ?? 0) + entry.observations);
  });
  const maximum = Math.max(0, ...counts.values());

  return (
    <div className="market-coverage-layout">
      <div className="market-map-scroll">
        <svg
          className="market-state-map"
          viewBox="0 0 460 500"
          role="img"
          aria-label="India state observation coverage map. Select a state to filter observations."
        >
          {INDIA_STATE_TILES.map((state) => {
            const observations = counts.get(stateKey(state.name)) ?? 0;
            const x = 10 + state.x * 42;
            const y = 10 + state.y * 42;
            return (
              <g
                key={state.name}
                className="market-state-tile"
                role="button"
                tabIndex={0}
                aria-label={`${state.name}: ${observations.toLocaleString("en-IN")} observations`}
                onClick={() => onSelectState(state.name)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    onSelectState(state.name);
                  }
                }}
              >
                <title>{`${state.name}: ${observations.toLocaleString("en-IN")} observations`}</title>
                <path
                  d={`M ${x + 20} ${y} L ${x + 40} ${y + 11} L ${x + 40} ${y + 32} L ${x + 20} ${y + 42} L ${x} ${y + 32} L ${x} ${y + 11} Z`}
                  fill={coverageColor(observations, maximum)}
                />
                <text x={x + 20} y={y + 24} textAnchor="middle">
                  {state.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <div className="market-coverage-legend" aria-label="Map legend">
        <strong>Relative observation coverage</strong>
        <span>
          <i style={{ background: "#22c55e" }} />
          90%+ of highest-volume state
        </span>
        <span>
          <i style={{ background: "#3b82f6" }} />
          50–89%
        </span>
        <span>
          <i style={{ background: "#facc15" }} />
          10–49%
        </span>
        <span>
          <i style={{ background: "#ef4444" }} />
          Under 10%
        </span>
        <span>
          <i style={{ background: "#475569" }} />
          No observations
        </span>
        <small>Counts come from verified government observations.</small>
      </div>
    </div>
  );
}

const formatCurrency = (value: number | null | undefined) => {
  if (value === null || value === undefined) return "—";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
};

const formatDate = (value: Date | string | null | undefined) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
};

const formatTimestamp = (value: Date | string | null | undefined) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(date);
};

const isSyncJobActive = (job: MarketPriceSyncJobDto | null) =>
  job?.status === "QUEUED" || job?.status === "RUNNING";

const syncJobTimestamp = (job: MarketPriceSyncJobDto) =>
  job.lastHeartbeatAt ?? job.completedAt ?? job.startedAt ?? job.createdAt;

const syncJobStatusColor = (status: MarketPriceSyncJobDto["status"]) => {
  switch (status) {
    case "SUCCEEDED":
      return "var(--success)";
    case "FAILED":
      return "var(--danger)";
    case "CANCELLED":
      return "var(--muted)";
    case "RUNNING":
      return "var(--info)";
    default:
      return "var(--warning)";
  }
};

export function MarketPriceManagementPage() {
  const [prices, setPrices] = useState<MarketPriceDto[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<MarketPriceQueryParams>({ page: 1, pageSize: 50 });
  const [draftFilters, setDraftFilters] = useState<MarketPriceQueryParams>({});
  const [syncing, setSyncing] = useState(false);
  const [activeSyncJob, setActiveSyncJob] = useState<MarketPriceSyncJobDto | null>(null);
  const [syncJobs, setSyncJobs] = useState<MarketPriceSyncJobDto[]>([]);
  const [syncStatusError, setSyncStatusError] = useState<string | null>(null);
  const [syncActionJobId, setSyncActionJobId] = useState<string | null>(null);
  const [rejectedJobId, setRejectedJobId] = useState<string | null>(null);
  const [rejectedRecords, setRejectedRecords] = useState<MarketPriceSyncRejectedRecordDto[]>([]);
  const [rejectedRecordsTotal, setRejectedRecordsTotal] = useState(0);
  const [rejectedRecordsLoading, setRejectedRecordsLoading] = useState(false);
  const [rejectedRecordsError, setRejectedRecordsError] = useState<string | null>(null);
  const [marketConfig, setMarketConfig] = useState<MarketPriceConfigDto | null>(null);
  const [configSource, setConfigSource] = useState<MarketPriceConfigDto["source"]>("AGMARKNET");
  const [configEnabled, setConfigEnabled] = useState(true);
  const [customProviderUrl, setCustomProviderUrl] = useState("");
  const [configLoading, setConfigLoading] = useState(true);
  const [configSaving, setConfigSaving] = useState(false);
  const [configError, setConfigError] = useState<string | null>(null);
  const [coverage, setCoverage] = useState<MarketPriceCoverageDto | null>(null);
  const [coverageError, setCoverageError] = useState<string | null>(null);
  const toast = useToast();

  const loadCoverage = useCallback(async () => {
    try {
      setCoverage(await getMarketPriceCoverage());
      setCoverageError(null);
    } catch (caughtError) {
      setCoverageError(
        caughtError instanceof Error ? caughtError.message : "Unable to load state coverage.",
      );
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    void getMarketPriceConfig()
      .then((config) => {
        if (!mounted) return;
        setMarketConfig(config);
        setConfigSource(config.source);
        setConfigEnabled(config.enabled);
        setCustomProviderUrl(config.customProviderUrl ?? config.baseUrl ?? "");
      })
      .catch((caughtError: unknown) => {
        if (mounted) {
          setConfigError(
            caughtError instanceof Error
              ? caughtError.message
              : "Unable to load market-price configuration.",
          );
        }
      })
      .finally(() => {
        if (mounted) setConfigLoading(false);
      });
    void loadCoverage();
    return () => {
      mounted = false;
    };
  }, [loadCoverage]);

  const handleSaveConfiguration = async () => {
    setConfigSaving(true);
    setConfigError(null);
    try {
      const saved = await updateMarketPriceConfig({
        source: configSource,
        enabled: configEnabled,
        customProviderUrl:
          configSource === "LOCAL_DATASTORE" ? null : customProviderUrl.trim() || null,
      });
      setMarketConfig(saved);
      setConfigSource(saved.source);
      setConfigEnabled(saved.enabled);
      setCustomProviderUrl(saved.customProviderUrl ?? saved.baseUrl ?? "");
      toast.showSuccess("Configuration saved", "Market price settings were saved to the backend.");
    } catch (caughtError) {
      const message =
        caughtError instanceof Error ? caughtError.message : "Unable to save configuration.";
      setConfigError(message);
      toast.showError("Save failed", message);
    } finally {
      setConfigSaving(false);
    }
  };

  const refreshSyncJobs = async () => {
    const [activeResult, historyResult] = await Promise.allSettled([
      getActiveMarketPriceSyncJob(),
      getMarketPriceSyncJobs(1, 10),
    ]);

    if (activeResult.status === "fulfilled") {
      setActiveSyncJob(activeResult.value);
      setSyncStatusError(null);
    } else {
      setSyncStatusError(
        activeResult.reason instanceof Error
          ? activeResult.reason.message
          : "Unable to load market-price sync status.",
      );
    }

    if (historyResult.status === "fulfilled") {
      const result = historyResult.value as { items?: MarketPriceSyncJobDto[] } | null;
      setSyncJobs(Array.isArray(result?.items) ? result.items : []);
    }
  };

  useEffect(() => {
    let mounted = true;
    void Promise.allSettled([getActiveMarketPriceSyncJob(), getMarketPriceSyncJobs(1, 10)]).then(
      ([activeResult, historyResult]) => {
        if (!mounted) return;
        if (activeResult.status === "fulfilled") {
          setActiveSyncJob(activeResult.value);
        } else {
          setSyncStatusError(
            activeResult.reason instanceof Error
              ? activeResult.reason.message
              : "Unable to load market-price sync status.",
          );
        }
        if (historyResult.status === "fulfilled") {
          const result = historyResult.value as { items?: MarketPriceSyncJobDto[] } | null;
          setSyncJobs(Array.isArray(result?.items) ? result.items : []);
        }
      },
    );
    return () => {
      mounted = false;
    };
  }, []);

  const inspectRejectedRecords = async (jobId: string) => {
    setRejectedJobId(jobId);
    setRejectedRecords([]);
    setRejectedRecordsTotal(0);
    setRejectedRecordsError(null);
    setRejectedRecordsLoading(true);
    try {
      const result = (await getMarketPriceSyncRejectedRecords(jobId, 1, 50)) as {
        items?: MarketPriceSyncRejectedRecordDto[];
        total?: number;
      };
      setRejectedRecords(Array.isArray(result?.items) ? result.items : []);
      setRejectedRecordsTotal(result?.total ?? 0);
    } catch (caughtError) {
      setRejectedRecordsError(
        caughtError instanceof Error ? caughtError.message : "Unable to load rejected records.",
      );
    } finally {
      setRejectedRecordsLoading(false);
    }
  };

  const handleSyncJobAction = async (jobId: string, action: "retry" | "cancel") => {
    setSyncActionJobId(jobId);
    try {
      const updatedJob =
        action === "retry"
          ? await retryMarketPriceSyncJob(jobId)
          : await cancelMarketPriceSyncJob(jobId);
      setActiveSyncJob(updatedJob);
      await refreshSyncJobs();
      toast.showSuccess(
        action === "retry" ? "Retry queued" : "Sync cancellation requested",
        action === "retry"
          ? "The retry has been queued. It is not complete yet."
          : "The sync job was cancelled.",
      );
    } catch (caughtError) {
      toast.showError(
        action === "retry" ? "Retry failed" : "Cancellation failed",
        caughtError instanceof Error ? caughtError.message : "Unable to update the sync job.",
      );
    } finally {
      setSyncActionJobId(null);
    }
  };

  const loadMarketPrices = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const listResponse = await fetchMarketPrices<MarketPriceListResponseDto>(filters);
      setPrices(listResponse.items ?? []);
      setTotal(listResponse.total);
    } catch (caughtError) {
      const message =
        caughtError instanceof Error
          ? caughtError.message
          : "Market price data could not be loaded.";
      setError(message);
      setPrices([]);
      setTotal(0);
    } finally {
      setIsLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    void loadMarketPrices();
  }, [loadMarketPrices]);

  useEffect(() => {
    if (!isSyncJobActive(activeSyncJob)) return;
    let mounted = true;
    let requestInFlight = false;
    let coverageRefreshCounter = 0;
    const poll = async () => {
      if (requestInFlight) return;
      requestInFlight = true;
      try {
        const latestJob = await getActiveMarketPriceSyncJob();
        if (!mounted) return;
        setActiveSyncJob(latestJob);
        setSyncStatusError(null);
        if (isSyncJobActive(latestJob)) {
          coverageRefreshCounter += 1;
          if (coverageRefreshCounter % 5 === 0) await loadCoverage();
        }
        if (!isSyncJobActive(latestJob)) {
          const result = await getMarketPriceSyncJobs(1, 10);
          const history = result as { items?: MarketPriceSyncJobDto[] } | null;
          if (mounted) setSyncJobs(Array.isArray(history?.items) ? history.items : []);
          if (mounted && isSyncJobActive(activeSyncJob)) {
            try {
              const latestConfig = await getMarketPriceConfig();
              if (mounted) {
                setMarketConfig(latestConfig);
                setConfigError(null);
              }
            } catch (caughtError) {
              if (mounted) {
                setConfigError(
                  caughtError instanceof Error
                    ? caughtError.message
                    : "Unable to refresh market-price configuration.",
                );
              }
            }
            await loadMarketPrices();
            await loadCoverage();
          }
        }
      } catch (caughtError) {
        if (mounted) {
          setSyncStatusError(
            caughtError instanceof Error
              ? caughtError.message
              : "Unable to refresh market-price sync status.",
          );
        }
      } finally {
        requestInFlight = false;
      }
    };
    const intervalId = window.setInterval(() => void poll(), 2000);
    return () => {
      mounted = false;
      window.clearInterval(intervalId);
    };
  }, [activeSyncJob?.id, activeSyncJob?.status, loadCoverage, loadMarketPrices]);

  const handleForceSync = async () => {
    setSyncing(true);
    try {
      const result = await syncMarketPricesNow();
      if (result.performed) {
        if (result.job) setActiveSyncJob(result.job);
        setMarketConfig((current) =>
          current ? { ...current, lastSyncStatus: "PENDING" } : current,
        );
        toast.showSuccess(
          "Sync queued",
          "The request was accepted. Progress will appear below; enqueueing does not mean the sync has completed.",
        );
        await refreshSyncJobs();
      } else {
        toast.showError("Sync not performed", result.message);
      }
    } catch (caughtError) {
      toast.showError(
        "Sync failed",
        caughtError instanceof Error ? caughtError.message : "Unable to synchronize market prices.",
      );
    } finally {
      setSyncing(false);
    }
  };

  const statusJob = activeSyncJob ?? syncJobs[0] ?? null;
  const page = filters.page ?? 1;
  const pageSize = filters.pageSize ?? 50;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const updateDraftFilter = (
    key:
      | "state"
      | "district"
      | "marketName"
      | "cropName"
      | "cropId"
      | "varietyName"
      | "varietyId"
      | "observationDate"
      | "startDate"
      | "endDate",
    value: string,
  ) => {
    setDraftFilters((current) => ({ ...current, [key]: value || undefined }));
  };
  const updateDraftPriceFilter = (key: "minPrice" | "maxPrice", value: string) => {
    setDraftFilters((current) => ({
      ...current,
      [key]: value === "" ? undefined : Number(value),
    }));
  };
  const applyFilters = () => {
    setFilters((current) => ({
      ...draftFilters,
      page: 1,
      pageSize: current.pageSize ?? 50,
      sortBy: current.sortBy ?? "priceDate",
      sortOrder: current.sortOrder ?? "desc",
    }));
  };
  const clearFilters = () => {
    setDraftFilters({});
    setFilters((current) => ({
      page: 1,
      pageSize: current.pageSize ?? 50,
      sortBy: current.sortBy ?? "priceDate",
      sortOrder: current.sortOrder ?? "desc",
    }));
  };
  const sortBy = (key: NonNullable<MarketPriceQueryParams["sortBy"]>) => {
    setFilters((current) => ({
      ...current,
      page: 1,
      sortBy: key,
      sortOrder: current.sortBy === key && current.sortOrder === "desc" ? "asc" : "desc",
    }));
  };
  const selectMapState = (state: string) => {
    const nextFilters = { ...filters, state, page: 1 };
    setDraftFilters((current) => ({ ...current, state }));
    setFilters(nextFilters);
  };

  if (isLoading) {
    return (
      <LoadingState
        title="Loading Market Prices"
        message="Fetching official market-price records from the backend API…"
      />
    );
  }

  if (error) {
    return (
      <ErrorState
        title="Market price data could not be loaded"
        message={error}
        onRetry={loadMarketPrices}
      />
    );
  }

  return (
    <div className="page-shell">
      <div className="page-header">
        <div className="page-header-row">
          <div>
            <h2 className="page-header-title">Market Prices</h2>
            <p className="page-header-subtitle">
              Official mandi rates with AGMARKNET integration and trend analysis
            </p>
          </div>
          <button
            className="primary-button"
            onClick={handleForceSync}
            disabled={
              syncing || configLoading || !configEnabled || configSource === "LOCAL_DATASTORE"
            }
            style={{ minWidth: "160px" }}
          >
            {syncing ? "⏳ Syncing..." : "🔄 Force Sync Now"}
          </button>
        </div>
      </div>

      <section className="admin-card market-config-card" aria-labelledby="market-config-title">
        <div className="admin-card-header">
          <div>
            <h3 id="market-config-title" className="admin-card-title">
              Market Price Configuration
            </h3>
            <p className="market-config-description">
              Archived manual records remain preserved for audit. Select a government feed to fetch
              verified observations.
            </p>
          </div>
          <div className="market-sync-summary">
            <strong>Last Sync Status</strong>
            <span>
              {marketConfig?.lastSyncAt ? formatTimestamp(marketConfig.lastSyncAt) : "Never synced"}
              {" · "}
              {marketConfig?.lastSyncStatus ?? "NEVER"}
            </span>
          </div>
        </div>
        {configError && (
          <p role="alert" className="market-inline-error">
            {configError}
          </p>
        )}
        {configLoading ? (
          <p role="status">Loading configuration from backend…</p>
        ) : (
          <>
            <div className="market-config-fields">
              <label className="market-config-field">
                <span>Market price source</span>
                <select
                  className="form-select"
                  aria-label="Market price source"
                  value={configSource}
                  onChange={(event) =>
                    setConfigSource(event.target.value as MarketPriceConfigDto["source"])
                  }
                  disabled={configSaving}
                >
                  <option value="LOCAL_DATASTORE">Legacy local archive</option>
                  <option value="AGMARKNET">AGMARKNET Integration</option>
                  <option value="ENAM">e-NAM Integration</option>
                </select>
              </label>
              <label className="market-config-field">
                <span>Custom Provider Base URL</span>
                <input
                  className="form-input"
                  aria-label="Custom Provider Base URL"
                  type="url"
                  placeholder="https://provider.example/api/market-prices"
                  value={customProviderUrl}
                  onChange={(event) => setCustomProviderUrl(event.target.value)}
                  disabled={configSource === "LOCAL_DATASTORE" || configSaving}
                />
              </label>
              <label className="market-refresh-toggle">
                <input
                  type="checkbox"
                  checked={configEnabled}
                  onChange={(event) => setConfigEnabled(event.target.checked)}
                  disabled={configSaving}
                />
                <span>
                  <strong>Enable Automated Refresh</strong>
                  <small>
                    External sources sync on the configured schedule (
                    {marketConfig?.refreshIntervalMin ?? 60} min).
                  </small>
                </span>
              </label>
            </div>

            <div className="market-coverage-section">
              <div>
                <h4>Verified Government Data Coverage</h4>
                <p>Select any state to filter the observation explorer.</p>
              </div>
              {coverageError && (
                <p role="alert" className="market-inline-error">
                  {coverageError}
                </p>
              )}
              <StateCoverageMap coverage={coverage} onSelectState={selectMapState} />
              {coverage && (
                <div className="market-coverage-stats">
                  <strong>Key Stats</strong>
                  <span>
                    States: {(coverage.states ?? 0).toLocaleString("en-IN")} | Districts:{" "}
                    {(coverage.districts ?? 0).toLocaleString("en-IN")} | Mandis:{" "}
                    {(coverage.mandis ?? 0).toLocaleString("en-IN")}
                  </span>
                  <span>
                    Data Synced: {(coverage.observations ?? 0).toLocaleString("en-IN")} | Unmatched:{" "}
                    {(coverage.unmatchedRecords ?? 0).toLocaleString("en-IN")}
                  </span>
                </div>
              )}
            </div>

            <div className="market-config-actions">
              <button
                type="button"
                className="primary-button"
                onClick={() => void handleSaveConfiguration()}
                disabled={configSaving}
              >
                {configSaving ? "Saving…" : "Save Configuration"}
              </button>
            </div>
          </>
        )}
      </section>

      <section className="admin-card" aria-labelledby="market-sync-status-title">
        <div className="admin-card-header">
          <div>
            <h3 id="market-sync-status-title" className="admin-card-title">
              Background sync status
            </h3>
            <p style={{ color: "var(--muted)", marginTop: 4, fontSize: "0.9rem" }}>
              Queue acceptance is not completion. Status updates while a job is queued or running.
            </p>
          </div>
          <button type="button" className="secondary-button" onClick={() => void refreshSyncJobs()}>
            Refresh status
          </button>
        </div>

        {syncStatusError && (
          <p role="alert" style={{ color: "var(--danger)" }}>
            {syncStatusError}
          </p>
        )}

        {statusJob ? (
          <div style={{ display: "grid", gap: 16 }}>
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12 }}>
              <strong style={{ color: syncJobStatusColor(statusJob.status) }}>
                {statusJob.status === "QUEUED"
                  ? "Queued — waiting to start"
                  : statusJob.status === "RUNNING"
                    ? "RUNNING — sync in progress"
                    : `Latest job: ${statusJob.status}`}
              </strong>
              {activeSyncJob && <span>Active job {statusJob.id}</span>}
              {!activeSyncJob && <span>Job {statusJob.id}</span>}
              <span>Source: {statusJob.source}</span>
              <span>Latest update: {formatTimestamp(syncJobTimestamp(statusJob))}</span>
              {statusJob.totalRecords !== null && (
                <span>
                  {statusJob.totalRecords > 0
                    ? `${Math.min(100, Math.round((statusJob.recordsReceived / statusJob.totalRecords) * 100))}% received`
                    : "0% received"}
                </span>
              )}
              {isSyncJobActive(statusJob) && (
                <button
                  type="button"
                  className="danger-button"
                  disabled={syncActionJobId === statusJob.id}
                  onClick={() => void handleSyncJobAction(statusJob.id, "cancel")}
                >
                  {syncActionJobId === statusJob.id ? "Cancelling…" : "Cancel sync"}
                </button>
              )}
            </div>

            <div
              className="kpi-grid"
              style={{ gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))" }}
            >
              <AdminMetricCard
                label="Pages fetched"
                value={String(statusJob.pagesFetched)}
                detail={`Next offset ${statusJob.nextOffset}`}
              />
              <AdminMetricCard
                label="Records received"
                value={String(statusJob.recordsReceived)}
                detail={
                  statusJob.totalRecords === null ? "Total unknown" : `of ${statusJob.totalRecords}`
                }
              />
              <AdminMetricCard
                label="Validated"
                value={String(statusJob.recordsValidated)}
                detail="Feed rows passing validation"
              />
              <AdminMetricCard
                label="Matched"
                value={String(statusJob.recordsPersisted)}
                detail="Observations persisted"
              />
              <AdminMetricCard
                label="Inserted"
                value={String(statusJob.recordsInserted)}
                detail="New observations"
              />
              <AdminMetricCard
                label="Updated"
                value={String(statusJob.recordsUpdated)}
                detail="Existing observation refreshes"
              />
              <AdminMetricCard
                label="Unmatched"
                value={String(statusJob.recordsUnmatched)}
                detail="Crop or variety unresolved"
              />
              <AdminMetricCard
                label="Rejected"
                value={String(statusJob.recordsRejected)}
                detail="Invalid feed rows"
              />
            </div>

            <div>
              <strong>State coverage</strong>
              <p>
                {statusJob.stateCoverage.length
                  ? statusJob.stateCoverage.join(", ")
                  : "No states recorded yet."}
              </p>
              <strong>District coverage</strong>
              <p>
                {statusJob.districtCoverage.length
                  ? statusJob.districtCoverage.join(", ")
                  : "No districts recorded yet."}
              </p>
            </div>

            {(statusJob.status === "FAILED" || statusJob.errorCode || statusJob.errorMessage) && (
              <div role="alert" style={{ color: "var(--danger)" }}>
                <strong>Sync failure</strong>
                <p>
                  {[statusJob.errorCode, statusJob.errorMessage].filter(Boolean).join(" — ") ||
                    "The sync job failed."}
                </p>
              </div>
            )}
            {!activeSyncJob && (
              <p>
                No active background sync job. The latest job status above reflects its final
                recorded state.
              </p>
            )}
          </div>
        ) : (
          <p>No active background sync job.</p>
        )}

        {syncJobs.length > 0 && (
          <div style={{ marginTop: 20 }}>
            <h4>Recent sync jobs</h4>
            <div className="data-table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Status</th>
                    <th>Latest update</th>
                    <th>Pages</th>
                    <th>Received</th>
                    <th>Validated</th>
                    <th>Matched</th>
                    <th>Inserted</th>
                    <th>Updated</th>
                    <th>Rejected</th>
                    <th>Unmatched</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {syncJobs.map((job) => (
                    <tr key={job.id}>
                      <td>
                        <strong style={{ color: syncJobStatusColor(job.status) }}>
                          {job.status === "QUEUED" ? "QUEUED — pending" : job.status}
                        </strong>
                        <div style={{ fontSize: "0.75rem" }}>Job {job.id}</div>
                      </td>
                      <td>{formatTimestamp(syncJobTimestamp(job))}</td>
                      <td>{job.pagesFetched}</td>
                      <td>
                        {job.recordsReceived}
                        {job.totalRecords === null ? "" : ` / ${job.totalRecords}`}
                      </td>
                      <td>{job.recordsValidated}</td>
                      <td>{job.recordsPersisted}</td>
                      <td>{job.recordsInserted}</td>
                      <td>{job.recordsUpdated}</td>
                      <td>{job.recordsRejected}</td>
                      <td>{job.recordsUnmatched}</td>
                      <td>
                        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                          {job.rejectedRecordCount > 0 && (
                            <button
                              type="button"
                              className="ghost-button"
                              onClick={() => void inspectRejectedRecords(job.id)}
                            >
                              Inspect rejected ({job.rejectedRecordCount})
                            </button>
                          )}
                          {job.status === "FAILED" && (
                            <button
                              type="button"
                              className="secondary-button"
                              disabled={syncActionJobId === job.id}
                              onClick={() => void handleSyncJobAction(job.id, "retry")}
                            >
                              Retry
                            </button>
                          )}
                          {job.status === "QUEUED" || job.status === "RUNNING" ? (
                            <button
                              type="button"
                              className="danger-button"
                              disabled={syncActionJobId === job.id}
                              onClick={() => void handleSyncJobAction(job.id, "cancel")}
                            >
                              Cancel
                            </button>
                          ) : null}
                        </div>
                        {(job.errorCode || job.errorMessage) && (
                          <p role="alert" style={{ color: "var(--danger)", maxWidth: 260 }}>
                            {[job.errorCode, job.errorMessage].filter(Boolean).join(" — ")}
                          </p>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {rejectedJobId && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="rejected-records-title"
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1000,
            background: "rgba(0, 0, 0, 0.55)",
            display: "grid",
            placeItems: "center",
            padding: 20,
          }}
        >
          <section
            className="admin-card"
            style={{ width: "min(900px, 100%)", maxHeight: "85vh", overflow: "auto" }}
          >
            <div className="admin-card-header">
              <div>
                <h3 id="rejected-records-title" className="admin-card-title">
                  Rejected records
                </h3>
                <p>
                  Job {rejectedJobId} · {rejectedRecordsTotal} total
                </p>
              </div>
              <button
                type="button"
                className="secondary-button"
                onClick={() => setRejectedJobId(null)}
              >
                Close
              </button>
            </div>
            {rejectedRecordsLoading ? <p role="status">Loading rejected records…</p> : null}
            {rejectedRecordsError ? (
              <p role="alert" style={{ color: "var(--danger)" }}>
                {rejectedRecordsError}
              </p>
            ) : null}
            {!rejectedRecordsLoading && !rejectedRecordsError && rejectedRecords.length === 0 && (
              <p>No rejected records were returned for this job.</p>
            )}
            {rejectedRecords.map((record) => (
              <article
                key={record.id}
                style={{ borderTop: "1px solid var(--border)", padding: "12px 0" }}
              >
                <strong>{record.errorCode}</strong>
                <span>
                  {" "}
                  · Page offset {record.offset}, record {record.recordIndex}
                </span>
                <p>{record.summary}</p>
                <pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
                  {JSON.stringify(record.record, null, 2)}
                </pre>
              </article>
            ))}
            {rejectedRecordsTotal > rejectedRecords.length && (
              <p>
                Showing {rejectedRecords.length} of {rejectedRecordsTotal} rejected records.
              </p>
            )}
          </section>
        </div>
      )}

      <section className="admin-card" aria-label="Market price data explorer">
        <h3 className="admin-card-title">AGMARKNET observation explorer</h3>
        <p>
          Search verified government observations. Historical manual records are retained for audit
          but excluded here.
        </p>
        <div
          className="filter-bar"
          style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))" }}
        >
          <input
            className="form-input"
            aria-label="State"
            placeholder="State"
            value={draftFilters.state ?? ""}
            onChange={(event) => updateDraftFilter("state", event.target.value)}
          />
          <input
            className="form-input"
            aria-label="District"
            placeholder="District"
            value={draftFilters.district ?? ""}
            onChange={(event) => updateDraftFilter("district", event.target.value)}
          />
          <input
            className="form-input"
            aria-label="City or mandi"
            placeholder="City / Mandi"
            value={draftFilters.marketName ?? ""}
            onChange={(event) => updateDraftFilter("marketName", event.target.value)}
          />
          <input
            className="form-input"
            aria-label="Crop name"
            placeholder="Crop name"
            value={draftFilters.cropName ?? ""}
            onChange={(event) => updateDraftFilter("cropName", event.target.value)}
          />
          <input
            className="form-input"
            aria-label="Crop ID"
            placeholder="Crop ID"
            value={draftFilters.cropId ?? ""}
            onChange={(event) => updateDraftFilter("cropId", event.target.value)}
          />
          <input
            className="form-input"
            aria-label="Variety name"
            placeholder="Variety name"
            value={draftFilters.varietyName ?? ""}
            onChange={(event) => updateDraftFilter("varietyName", event.target.value)}
          />
          <input
            className="form-input"
            aria-label="Variety ID"
            placeholder="Variety ID"
            value={draftFilters.varietyId ?? ""}
            onChange={(event) => updateDraftFilter("varietyId", event.target.value)}
          />
          <input
            className="form-input"
            aria-label="Observation date"
            type="date"
            value={draftFilters.observationDate ?? ""}
            onChange={(event) => updateDraftFilter("observationDate", event.target.value)}
          />
          <input
            className="form-input"
            aria-label="Start date"
            type="date"
            value={draftFilters.startDate ?? ""}
            onChange={(event) => updateDraftFilter("startDate", event.target.value)}
          />
          <input
            className="form-input"
            aria-label="End date"
            type="date"
            value={draftFilters.endDate ?? ""}
            onChange={(event) => updateDraftFilter("endDate", event.target.value)}
          />
          <input
            className="form-input"
            aria-label="Minimum modal price"
            type="number"
            min="0"
            placeholder="Modal price from"
            value={draftFilters.minPrice ?? ""}
            onChange={(event) => updateDraftPriceFilter("minPrice", event.target.value)}
          />
          <input
            className="form-input"
            aria-label="Maximum modal price"
            type="number"
            min="0"
            placeholder="Modal price to"
            value={draftFilters.maxPrice ?? ""}
            onChange={(event) => updateDraftPriceFilter("maxPrice", event.target.value)}
          />
          <select
            className="form-select"
            aria-label="Sort observations"
            value={`${filters.sortBy ?? "priceDate"}:${filters.sortOrder ?? "desc"}`}
            onChange={(event) => {
              const [sortKey, sortDirection] = event.target.value.split(":") as [
                NonNullable<MarketPriceQueryParams["sortBy"]>,
                "asc" | "desc",
              ];
              setFilters((current) => ({
                ...current,
                page: 1,
                sortBy: sortKey,
                sortOrder: sortDirection,
              }));
            }}
          >
            <option value="priceDate:desc">Newest observation</option>
            <option value="priceDate:asc">Oldest observation</option>
            <option value="cropName:asc">Crop name A–Z</option>
            <option value="marketName:asc">Mandi A–Z</option>
            <option value="state:asc">State A–Z</option>
            <option value="modalPrice:asc">Modal price low–high</option>
            <option value="modalPrice:desc">Modal price high–low</option>
            <option value="minimumPrice:asc">Minimum price low–high</option>
            <option value="maximumPrice:desc">Maximum price high–low</option>
          </select>
        </div>
        <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
          <button type="button" className="primary-button" onClick={applyFilters}>
            Search observations
          </button>
          <button type="button" className="secondary-button" onClick={clearFilters}>
            Clear filters
          </button>
        </div>
      </section>

      {prices.length === 0 && !isLoading ? (
        <EmptyState
          title="No government observations found"
          message="Try widening the filters or run an AGMARKNET sync. Manual archive records are intentionally excluded."
        />
      ) : (
        <div className="data-table-wrap">
          <table>
            <thead>
              <tr>
                <th>
                  <button type="button" className="ghost-button" onClick={() => sortBy("cropName")}>
                    Crop / Variety
                  </button>
                </th>
                <th>
                  <button
                    type="button"
                    className="ghost-button"
                    onClick={() => sortBy("marketName")}
                  >
                    Mandi / District / State
                  </button>
                </th>
                <th>
                  <button
                    type="button"
                    className="ghost-button"
                    onClick={() => sortBy("priceDate")}
                  >
                    Observation date
                  </button>
                </th>
                <th>
                  <button
                    type="button"
                    className="ghost-button"
                    onClick={() => sortBy("minimumPrice")}
                  >
                    Min price
                  </button>
                </th>
                <th>
                  <button
                    type="button"
                    className="ghost-button"
                    onClick={() => sortBy("maximumPrice")}
                  >
                    Max price
                  </button>
                </th>
                <th>
                  <button
                    type="button"
                    className="ghost-button"
                    onClick={() => sortBy("modalPrice")}
                  >
                    Modal price
                  </button>
                </th>
                <th>Source</th>
              </tr>
            </thead>
            <tbody>
              {prices.map((price) => (
                <tr key={price.id}>
                  <td>
                    <div style={{ fontWeight: 600 }}>{price.cropName ?? "Unknown crop"}</div>
                    <div style={{ fontSize: "0.75rem", color: "var(--muted)" }}>
                      {price.cropId} · {price.varietyName ?? "No variety"}
                    </div>
                  </td>
                  <td>
                    {price.marketName}
                    <div style={{ fontSize: "0.75rem", color: "var(--muted)" }}>
                      {[price.district, price.state].filter(Boolean).join(", ") || "—"}
                    </div>
                  </td>
                  <td>{formatDate(price.priceDate)}</td>
                  <td>{formatCurrency(price.minimumPrice)}</td>
                  <td>{formatCurrency(price.maximumPrice)}</td>
                  <td>{formatCurrency(price.modalPrice)}</td>
                  <td>{price.source}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div
        className="pagination-controls"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          marginTop: 16,
        }}
      >
        <span>
          Showing {total === 0 ? 0 : (page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)}{" "}
          of {total} observations
        </span>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <label htmlFor="market-price-page-size">Rows</label>
          <select
            id="market-price-page-size"
            className="form-select"
            value={pageSize}
            onChange={(event) =>
              setFilters((current) => ({
                ...current,
                page: 1,
                pageSize: Number(event.target.value),
              }))
            }
          >
            {[25, 50, 100].map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="secondary-button"
            disabled={page <= 1 || isLoading}
            onClick={() => setFilters((current) => ({ ...current, page: page - 1 }))}
          >
            Previous
          </button>
          <span>
            Page {page} of {pageCount}
          </span>
          <button
            type="button"
            className="secondary-button"
            disabled={page >= pageCount || isLoading}
            onClick={() => setFilters((current) => ({ ...current, page: page + 1 }))}
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
