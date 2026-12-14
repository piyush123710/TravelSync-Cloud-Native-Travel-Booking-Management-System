import { useState } from 'react';
import { Play, Loader2 } from 'lucide-react';
import { useAppSelector } from '../store/store.ts';

interface ApiProbeResult {
  endpoint: string;
  status: number;
  serverTimeMs: string;
  roundTripMs: number;
  summary: string;
}

const ENDPOINTS = [
  { label: 'Query Paginated Bookings (Page 1, 25 rows)', url: '/api/catalog/bookings?page=1&pageSize=25' },
  { label: 'Filter Confirmed Tokyo Corridor', url: '/api/catalog/bookings?hub=HND&status=Confirmed' },
  { label: 'Aggregate 15,480-Record Analytics', url: '/api/catalog/stats' },
  { label: 'Fetch Single PNR + Multi-Leg Itinerary', url: '/api/catalog/bookings/TS-25480' },
  { label: 'Fetch Featured Travel Corridors', url: '/api/routes/featured' },
];

export function AnalyticsPage() {
  const { stats, loadingStats } = useAppSelector((s) => s.catalog);
  const [selectedEndpoint, setSelectedEndpoint] = useState(ENDPOINTS[0].url);
  const [probing, setProbing] = useState(false);
  const [probeHistory, setProbeHistory] = useState<ApiProbeResult[]>([]);

  const handleRunProbe = async () => {
    setProbing(true);
    const start = performance.now();
    try {
      const res = await fetch(selectedEndpoint);
      const roundTripMs = Number((performance.now() - start).toFixed(2));
      const serverTimeMs = res.headers.get('X-Response-Time-Ms') || '—';
      const data = await res.json();
      const summary = Array.isArray(data.items)
        ? `${data.items.length} items returned (${data.total} total matches)`
        : data.totalBookings
          ? `${data.totalBookings.toLocaleString()} records aggregated`
          : data.pnrCode
            ? `${data.pnrCode} (${data.legs?.length || 0} itinerary legs)`
            : `${data.routes?.length || 0} routes returned`;

      setProbeHistory((prev) => [
        {
          endpoint: selectedEndpoint,
          status: res.status,
          serverTimeMs,
          roundTripMs,
          summary,
        },
        ...prev.slice(0, 5),
      ]);
    } finally {
      setProbing(false);
    }
  };

  if (loadingStats || !stats) {
    return (
      <div className="space-y-6">
        <div className="h-32 bg-white border border-slate-200 rounded-xl animate-pulse" />
        <div className="h-64 bg-white border border-slate-200 rounded-xl animate-pulse" />
      </div>
    );
  }

  const maxServiceVolume = Math.max(...stats.byServiceType.map((s) => s.volumeUsd), 1);

  return (
    <div className="space-y-8">
      {/* Status Breakdown Strip */}
      <section className="grid grid-cols-2 sm:grid-cols-5 gap-4">
        {[
          { label: 'Confirmed', value: stats.confirmedCount },
          { label: 'Checked In', value: stats.checkedInCount },
          { label: 'Pending', value: stats.pendingCount },
          { label: 'Completed', value: stats.completedCount },
          { label: 'Cancelled', value: stats.cancelledCount },
        ].map((item) => (
          <div key={item.label} className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="text-xs text-slate-500 mb-1">{item.label}</div>
            <div className="font-mono tabular-nums text-xl font-semibold text-slate-900">
              {item.value.toLocaleString()}
            </div>
          </div>
        ))}
      </section>

      {/* Service Type Distribution & Top Hubs */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="text-base font-semibold text-slate-900 mb-1">
            Volume by Service Category
          </h2>
          <p className="text-xs text-slate-500 mb-5">
            Computed across all {stats.totalBookings.toLocaleString()} synthetic reservations
          </p>

          <div className="space-y-4">
            {stats.byServiceType.map((row) => {
              const pct = Math.round((row.volumeUsd / maxServiceVolume) * 100);
              return (
                <div key={row.serviceType}>
                  <div className="flex items-center justify-between text-sm mb-1.5">
                    <span className="font-medium text-slate-900">{row.serviceType}</span>
                    <span className="font-mono tabular-nums text-xs text-slate-600">
                      {row.count.toLocaleString()} bookings · $
                      {(row.volumeUsd / 1_000_000).toFixed(2)}M
                    </span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-sky-700 rounded-full"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="text-base font-semibold text-slate-900">Global Hub Traffic</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Outbound and inbound reservations by airport code
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="py-2.5 px-6">Hub</th>
                  <th className="py-2.5 px-4 text-right">Outbound</th>
                  <th className="py-2.5 px-4 text-right">Inbound</th>
                  <th className="py-2.5 px-6 text-right">Volume</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {stats.byHub.slice(0, 7).map((hub) => (
                  <tr key={hub.code} className="hover:bg-slate-50">
                    <td className="py-2.5 px-6">
                      <span className="font-mono font-semibold text-slate-900 mr-2">
                        {hub.code}
                      </span>
                      <span className="text-xs text-slate-500">{hub.city}</span>
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-xs text-slate-700">
                      {hub.outbound.toLocaleString()}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-xs text-slate-700">
                      {hub.inbound.toLocaleString()}
                    </td>
                    <td className="py-2.5 px-6 text-right font-mono tabular-nums text-xs font-medium text-slate-900">
                      ${(hub.volumeUsd / 1_000_000).toFixed(2)}M
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Live API Query Latency Tester */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <h2 className="text-base font-semibold text-slate-900">REST API Query Benchmark</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Execute live queries against the Express backend and inspect measured server and round-trip latency
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Select API endpoint"
              value={selectedEndpoint}
              onChange={(e) => setSelectedEndpoint(e.target.value)}
              className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg max-w-xs"
            >
              {ENDPOINTS.map((ep) => (
                <option key={ep.url} value={ep.url}>
                  {ep.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={probing}
              onClick={() => void handleRunProbe()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-sky-700 hover:bg-sky-800 rounded-lg whitespace-nowrap"
            >
              {probing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Play className="w-3.5 h-3.5" />
              )}
              Run Query
            </button>
          </div>
        </div>

        {probeHistory.length === 0 ? (
          <p className="text-sm text-slate-500 pt-5">
            Click Run Query above to measure a live endpoint response against the 15,480-record catalog.
          </p>
        ) : (
          <div className="overflow-x-auto pt-4">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="py-2.5 pr-4">Endpoint</th>
                  <th className="py-2.5 px-4">HTTP</th>
                  <th className="py-2.5 px-4 text-right">Server Time</th>
                  <th className="py-2.5 px-4 text-right">Round Trip</th>
                  <th className="py-2.5 pl-4">Response Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {probeHistory.map((row, idx) => (
                  <tr key={idx}>
                    <td className="py-2.5 pr-4 font-mono text-slate-800">{row.endpoint}</td>
                    <td className="py-2.5 px-4 font-mono text-emerald-700">{row.status}</td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                      {row.serverTimeMs} ms
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                      {row.roundTripMs} ms
                    </td>
                    <td className="py-2.5 pl-4 text-slate-600">{row.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
