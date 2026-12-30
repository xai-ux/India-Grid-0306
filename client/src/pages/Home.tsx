import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import type { LucideIcon } from "lucide-react";
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  BatteryCharging,
  Bell,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Clock3,
  CloudSun,
  Command,
  Download,
  Gauge,
  GitBranch,
  Home,
  Leaf,
  MapPin,
  Menu,
  MoreHorizontal,
  RefreshCw,
  Search,
  Settings2,
  ShieldCheck,
  Sun,
  Users,
  Wind,
  X,
  Zap,
} from "lucide-react";
import {
  Area,
  ComposedChart,
  CartesianGrid,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";
import NeighborhoodPlanner, { type NeighborhoodProfile } from "../components/NeighborhoodPlanner";

const Grid3D = lazy(() => import("../components/Grid3D"));
import { averageDeviation, countNotStable } from "../lib/grid";

type PageKey = "overview" | "forecasts" | "feeders" | "alerts" | "programs";
type RangeKey = "24h" | "48h" | "7d";
type FeederStatus = "Stable" | "Watch" | "Critical";

type Feeder = {
  id: string;
  name: string;
  substation: string;
  renewable: number;
  deviation: number;
  risk: number;
  status: FeederStatus;
  time: string;
};

type Region = {
  name: string;
  remc: string;
  demandFactor: number;
  solarFactor: number;
  windFactor: number;
  renewableShare: number;
  stress: number;
  feeders: Feeder[];
};

type AlertSignal = {
  id: string;
  severity: "critical" | "watch";
  title: string;
  description: string;
  time: string;
  tag: string;
};

const regions: Region[] = [
  {
    name: "Karnataka",
    remc: "Southern REMC",
    demandFactor: 1,
    solarFactor: 1,
    windFactor: 1,
    renewableShare: 29,
    stress: 2,
    feeders: [
      { id: "KA-12", name: "Yelahanka North", substation: "Bengaluru Urban", renewable: 68, deviation: 8.4, risk: 86, status: "Critical", time: "18:00–20:00" },
      { id: "KA-07", name: "Mysuru South", substation: "Mysuru District", renewable: 54, deviation: 4.1, risk: 61, status: "Watch", time: "18:30–19:30" },
      { id: "KA-21", name: "Hubballi East", substation: "Dharwad District", renewable: 41, deviation: 2.2, risk: 28, status: "Stable", time: "—" },
      { id: "KA-04", name: "Koppal Solar Hub", substation: "Koppal District", renewable: 79, deviation: 6.7, risk: 57, status: "Watch", time: "17:30–18:30" },
    ],
  },
  {
    name: "Rajasthan",
    remc: "Northern REMC",
    demandFactor: 1.08,
    solarFactor: 1.18,
    windFactor: 0.86,
    renewableShare: 20,
    stress: 3,
    feeders: [
      { id: "RJ-03", name: "Jaisalmer East", substation: "Jaisalmer District", renewable: 82, deviation: 9.1, risk: 91, status: "Critical", time: "18:00–20:30" },
      { id: "RJ-11", name: "Bikaner South", substation: "Bikaner District", renewable: 76, deviation: 6.3, risk: 72, status: "Watch", time: "17:30–19:00" },
      { id: "RJ-08", name: "Barmer North", substation: "Barmer District", renewable: 63, deviation: 3.6, risk: 48, status: "Watch", time: "19:00–20:00" },
      { id: "RJ-16", name: "Jaipur Central", substation: "Jaipur Urban", renewable: 32, deviation: 1.8, risk: 19, status: "Stable", time: "—" },
    ],
  },
  {
    name: "Tamil Nadu",
    remc: "Southern REMC",
    demandFactor: 1.12,
    solarFactor: 0.92,
    windFactor: 1.16,
    renewableShare: 18,
    stress: 2,
    feeders: [
      { id: "TN-09", name: "Tirunelveli West", substation: "Tirunelveli District", renewable: 73, deviation: 8.6, risk: 88, status: "Critical", time: "18:00–20:00" },
      { id: "TN-14", name: "Tuticorin Coast", substation: "Thoothukudi District", renewable: 70, deviation: 5.8, risk: 69, status: "Watch", time: "17:30–19:30" },
      { id: "TN-02", name: "Coimbatore North", substation: "Coimbatore Urban", renewable: 38, deviation: 2.9, risk: 33, status: "Stable", time: "—" },
      { id: "TN-18", name: "Erode East", substation: "Erode District", renewable: 46, deviation: 4.4, risk: 53, status: "Watch", time: "19:00–20:00" },
    ],
  },
  {
    name: "Gujarat",
    remc: "Western REMC",
    demandFactor: 1.04,
    solarFactor: 1.1,
    windFactor: 1.08,
    renewableShare: 14,
    stress: 1,
    feeders: [
      { id: "GJ-06", name: "Kutch Solar Link", substation: "Kutch District", renewable: 80, deviation: 7.3, risk: 78, status: "Critical", time: "18:00–19:30" },
      { id: "GJ-13", name: "Bhuj East", substation: "Kutch District", renewable: 58, deviation: 4.2, risk: 56, status: "Watch", time: "18:30–20:00" },
      { id: "GJ-22", name: "Rajkot West", substation: "Rajkot District", renewable: 43, deviation: 2.1, risk: 26, status: "Stable", time: "—" },
      { id: "GJ-01", name: "Surat South", substation: "Surat Urban", renewable: 28, deviation: 1.5, risk: 18, status: "Stable", time: "—" },
    ],
  },
];

const neighborhoodAssumptions = [
  { homes: 860, businesses: 72, rooftopSolarKw: 640, batteryKw: 150, batteryKwh: 300, peakGapKw: 240, lowIncomePriorityPct: 62 },
  { homes: 540, businesses: 34, rooftopSolarKw: 390, batteryKw: 100, batteryKwh: 200, peakGapKw: 160, lowIncomePriorityPct: 58 },
  { homes: 1050, businesses: 86, rooftopSolarKw: 710, batteryKw: 200, batteryKwh: 400, peakGapKw: 260, lowIncomePriorityPct: 60 },
  { homes: 410, businesses: 28, rooftopSolarKw: 520, batteryKw: 120, batteryKwh: 240, peakGapKw: 150, lowIncomePriorityPct: 65 },
];

function buildNeighborhoodProfiles(region: Region): NeighborhoodProfile[] {
  return region.feeders.map((feeder, index) => ({ feeder, ...neighborhoodAssumptions[index % neighborhoodAssumptions.length] }));
}

const base24 = [
  { label: "00:00", demand: 178, solar: 0, wind: 61 },
  { label: "02:00", demand: 166, solar: 0, wind: 58 },
  { label: "04:00", demand: 161, solar: 0, wind: 55 },
  { label: "06:00", demand: 183, solar: 10, wind: 54 },
  { label: "08:00", demand: 229, solar: 74, wind: 58 },
  { label: "10:00", demand: 264, solar: 138, wind: 64 },
  { label: "12:00", demand: 281, solar: 171, wind: 69 },
  { label: "14:00", demand: 273, solar: 154, wind: 73 },
  { label: "16:00", demand: 267, solar: 96, wind: 79 },
  { label: "18:00", demand: 331, solar: 22, wind: 88 },
  { label: "20:00", demand: 352, solar: 0, wind: 84 },
  { label: "22:00", demand: 262, solar: 0, wind: 76 },
  { label: "24:00", demand: 198, solar: 0, wind: 67 },
];

const weekData = [
  { label: "Mon", demand: 258, solar: 118, wind: 72 },
  { label: "Tue", demand: 264, solar: 130, wind: 68 },
  { label: "Wed", demand: 273, solar: 125, wind: 75 },
  { label: "Thu", demand: 267, solar: 112, wind: 81 },
  { label: "Fri", demand: 279, solar: 132, wind: 74 },
  { label: "Sat", demand: 251, solar: 141, wind: 78 },
  { label: "Sun", demand: 244, solar: 136, wind: 82 },
];

const navItems: { key: PageKey; label: string; icon: LucideIcon; count?: number }[] = [
  { key: "overview", label: "Overview", icon: Gauge },
  { key: "programs", label: "Neighbourhood plans", icon: Home },
  { key: "forecasts", label: "Forecast center", icon: Activity },
  { key: "feeders", label: "Feeder network", icon: GitBranch },
  { key: "alerts", label: "Stress alerts", icon: Bell, count: 2 },
];

const pageMeta: Record<PageKey, { eyebrow: string; title: string; description: string }> = {
  overview: { eyebrow: "SOUTHERN REMC  /  NEIGHBOURHOOD CONTROL ROOM", title: "Clean power, made dependable.", description: "Forecast local gaps. Coordinate affordable flexibility. Give the DISCOM a clear feeder-level signal." },
  forecasts: { eyebrow: "FORECAST & SCENARIOS", title: "See the ramp coming.", description: "A rolling view of demand, renewable output, and uncertainty." },
  feeders: { eyebrow: "DISTRIBUTION NETWORK", title: "Every feeder, in context.", description: "Prioritise the neighbourhoods where intervention matters most." },
  alerts: { eyebrow: "GRID-STRESS MONITOR", title: "Signals before the squeeze.", description: "Forecast-led deviation and ramp warnings, framed for operator action." },
  programs: { eyebrow: "LOCAL FLEXIBILITY  /  PILOT DESIGN", title: "Start where the gap appears.", description: "Shape an affordable, opt-in flexibility plan for each feeder community—and give the DISCOM a useful signal." },
};

function buildAlertSignals(region: Region): AlertSignal[] {
  const critical = region.feeders.find((feeder) => feeder.status === "Critical") ?? region.feeders[0];
  const watch = region.feeders.find((feeder) => feeder.status === "Watch") ?? region.feeders[1];
  return [
    { id: `${region.name}-${critical.id}-gap`, severity: "critical", title: "Evening supply gap forecast", description: `${critical.name} has an illustrative 15% shortfall risk as solar falls and local demand ramps.`, time: critical.time, tag: critical.name },
    { id: `${region.name}-${watch.id}-deviation`, severity: "watch", title: "Feeder deviation entering watch", description: `${watch.name} shows ${watch.deviation.toFixed(1)}% forecast-versus-schedule deviation in the synthetic scenario.`, time: "Next 30 min", tag: watch.name },
    { id: `${region.name}-ramp`, severity: "watch", title: "Fast evening net-load ramp", description: `${region.name}'s illustrative net load climbs quickly after solar output drops.`, time: "17:30–19:30", tag: `${region.name} regional signal` },
  ];
}

function buildChart(range: RangeKey, region: Region, tick: number) {
  const source = range === "7d" ? weekData : range === "48h" ? [...base24.slice(0, -1), ...base24] : base24;
  return source.map((point, index) => {
    const jitter = tick % 2 === 0 ? 0 : (index % 3 === 0 ? 2 : -1);
    const label = range === "48h" ? index === 24 ? "Day +2 00:00" : `${index < 12 ? "Today" : "Tomorrow"} ${point.label === "24:00" ? "00:00" : point.label}` : point.label;
    const demand = Math.round(point.demand * region.demandFactor + jitter);
    return {
      ...point,
      label,
      demand,
      demandBase: Math.round(demand * 0.92),
      demandBand: Math.round(demand * 0.16),
      solar: Math.round(point.solar * region.solarFactor),
      wind: Math.round(point.wind * region.windFactor),
    };
  });
}

function StatusPill({ status }: { status: FeederStatus }) {
  return <span className={`status-pill status-${status.toLowerCase()}`}><span className="status-dot" />{status}</span>;
}

function Sparkline({ color, values }: { color: string; values: number[] }) {
  const points = values.map((value, i) => `${(i / (values.length - 1)) * 62},${24 - value}`).join(" ");
  return <svg className="sparkline" viewBox="0 0 62 26" aria-hidden="true"><polyline points={points} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

function ChartTooltip({ active, payload, label }: { active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tooltip">
      <strong>{label}</strong>
      {payload.map((entry) => <div className="tooltip-row" key={entry.name}><span><i style={{ background: entry.color }} />{entry.name}</span><b>{entry.value} MW</b></div>)}
    </div>
  );
}

function ForecastChart({ data, range, setRange, regionName, compact = false }: { data: ReturnType<typeof buildChart>; range: RangeKey; setRange: (value: RangeKey) => void; regionName: string; compact?: boolean }) {
  return (
    <section className={`panel forecast-panel${compact ? " forecast-compact" : ""}`}>
      <div className="panel-heading forecast-heading">
        <div>
          <div className="panel-kicker"><span className="eyebrow-dot" />{regionName.toUpperCase()}  ·  AGGREGATED FEEDERS</div>
          <h2>{compact ? "Generation meets demand" : "Forecast envelope"}</h2>
          <p className="panel-subtitle">Solar + wind output against feeder demand <span className="info-mark" title="Synthetic forecast data for prototype only"><CircleHelp size={13} /></span></p>
        </div>
        <div className="chart-controls" aria-label="Chart time range">
          {(["24h", "48h", "7d"] as RangeKey[]).map((item) => <button key={item} className={`range-button${range === item ? " selected" : ""}`} onClick={() => setRange(item)}>{item}</button>)}
        </div>
      </div>
      <div className="chart-key">
        <span><i className="key-mark key-demand" />Demand forecast</span>
        <span><i className="key-mark key-solar" />Solar</span>
        <span><i className="key-mark key-wind" />Wind</span>
        <span className="confidence-label"><ShieldCheck size={13} />±8% illustrative band</span>
      </div>
      <div className={`chart-wrap${compact ? " chart-wrap-compact" : ""}`}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="solarGradient" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#bfdf73" stopOpacity={0.4} /><stop offset="100%" stopColor="#bfdf73" stopOpacity={0.02} /></linearGradient>
              <linearGradient id="windGradient" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#74b7a0" stopOpacity={0.28} /><stop offset="100%" stopColor="#74b7a0" stopOpacity={0.02} /></linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="#edf0eb" strokeDasharray="3 5" />
            <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: "#88938b", fontSize: 10, fontFamily: "DM Sans" }} interval="preserveStartEnd" minTickGap={16} />
            <YAxis axisLine={false} tickLine={false} tick={{ fill: "#88938b", fontSize: 10, fontFamily: "DM Sans" }} tickFormatter={(value) => `${value}`} width={38} domain={[0, 400]} />
            <Tooltip content={<ChartTooltip />} cursor={{ stroke: "#cbd2cb", strokeDasharray: "3 3" }} />
            <Area type="monotone" dataKey="demandBase" stackId="demandBand" name="" stroke="none" fill="transparent" fillOpacity={0} legendType="none" tooltipType="none" isAnimationActive={false} />
            <Area type="monotone" dataKey="demandBand" stackId="demandBand" name="Illustrative ±8% range" stroke="#c1cbb5" strokeWidth={1} strokeDasharray="2 4" fill="#dce5d0" fillOpacity={0.48} legendType="none" tooltipType="none" isAnimationActive={false} />
            <Area type="monotone" dataKey="solar" name="Solar" stroke="#9ab94d" strokeWidth={2} fill="url(#solarGradient)" activeDot={{ r: 4, strokeWidth: 0 }} />
            <Area type="monotone" dataKey="wind" name="Wind" stroke="#559981" strokeWidth={2} fill="url(#windGradient)" activeDot={{ r: 4, strokeWidth: 0 }} />
            <Line type="monotone" dataKey="demand" name="Demand forecast" stroke="#263a33" strokeWidth={2.6} strokeDasharray="5 4" dot={false} activeDot={{ r: 4, fill: "#263a33", stroke: "#fff", strokeWidth: 2 }} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      {compact && <div className="chart-note"><span><span className="live-dot" />Synthetic forecast · rolling refresh</span><span>Evening net-load ramp <b>+65 MW/h</b></span></div>}
    </section>
  );
}

function FeederTable({ rows, onSelect, compact = false }: { rows: Feeder[]; onSelect: (feeder: Feeder) => void; compact?: boolean }) {
  const visibleRows = compact ? rows.slice(0, 3) : rows;
  return (
    <div className="table-scroll">
      <table className="feeder-table">
        <thead><tr><th>FEEDER / SUBSTATION</th><th>RE SHARE</th><th>DEV. VS SCHEDULE</th><th>STRESS RISK</th><th>STATUS</th><th aria-label="Details" /></tr></thead>
        <tbody>{visibleRows.map((row) => (
          <tr key={row.id} onClick={() => onSelect(row)} tabIndex={0} onKeyDown={(event) => { if (event.key === "Enter") onSelect(row); }}>
            <td><div className="feeder-name">{row.name}<span>{row.id} <span className="table-sep">·</span> {row.substation}</span></div></td>
            <td><div className="share-cell"><span>{row.renewable}%</span><div className="share-track"><i style={{ width: `${row.renewable}%` }} /></div></div></td>
            <td><span className={row.deviation >= 7 ? "deviation-high" : "deviation-normal"}>{row.deviation.toFixed(1)}%</span></td>
            <td><div className="risk-cell"><span className={row.risk >= 75 ? "risk-high" : row.risk >= 50 ? "risk-medium" : "risk-low"}>{row.risk}</span><div className="risk-track"><i className={row.risk >= 75 ? "risk-bar-high" : row.risk >= 50 ? "risk-bar-medium" : "risk-bar-low"} style={{ width: `${row.risk}%` }} /></div></div></td>
            <td><StatusPill status={row.status} /></td>
            <td><button className="row-more" onClick={(event) => { event.stopPropagation(); onSelect(row); }} aria-label={`View ${row.name}`}><ChevronRight size={16} /></button></td>
          </tr>
        ))}</tbody>
      </table>
    </div>
  );
}

function App() {
  const [page, setPage] = useState<PageKey>(() => {
    const initialHash = window.location.hash.slice(1) as PageKey;
    return navItems.some((item) => item.key === initialHash) ? initialHash : "overview";
  });
  const [regionName, setRegionName] = useState(() => {
    const fromUrl = new URLSearchParams(window.location.search).get("region");
    return regions.some((item) => item.name === fromUrl) ? fromUrl! : "Karnataka";
  });
  const [range, setRange] = useState<RangeKey>("24h");
  const [isLive, setIsLive] = useState(true);
  const [tick, setTick] = useState(0);
  const [lastUpdated, setLastUpdated] = useState(() => new Date());
  const [acknowledged, setAcknowledged] = useState<string[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("gridpulse:ack") ?? "[]");
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });
  const [queuedActions, setQueuedActions] = useState<string[]>([]);
  const [selectedFeeder, setSelectedFeeder] = useState<Feeder | null>(null);
  const [searchText, setSearchText] = useState("");
  const [batteryDispatchKw, setBatteryDispatchKw] = useState(90);
  const [selectedNeighborhoodId, setSelectedNeighborhoodId] = useState("KA-12");
  const [enrollmentPct, setEnrollmentPct] = useState(35);
  const [loadShiftPct, setLoadShiftPct] = useState(35);
  const [billCreditRupees, setBillCreditRupees] = useState(250);
  const [prioritizeAccess, setPrioritizeAccess] = useState(true);
  const [protectEssentialLoads, setProtectEssentialLoads] = useState(true);
  const [scenarioRun, setScenarioRun] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const region = regions.find((item) => item.name === regionName) ?? regions[0];
  const neighborhoods = useMemo(() => buildNeighborhoodProfiles(region), [region]);
  const alerts = useMemo(() => buildAlertSignals(region), [region]);
  const selectedNeighborhood = neighborhoods.find((item) => item.feeder.id === selectedNeighborhoodId) ?? neighborhoods[0];
  const enrolledHomeCount = Math.round(selectedNeighborhood.homes * enrollmentPct / 100);
  const enrolledBusinessCount = Math.round(selectedNeighborhood.businesses * enrollmentPct / 100);
  const flexibleLoadPotentialKw = enrolledHomeCount * 0.75 + enrolledBusinessCount * 2.5;
  const demandResponseKw = Math.round(flexibleLoadPotentialKw * loadShiftPct / 100);
  const estimatedFlexKw = batteryDispatchKw + demandResponseKw;
  const flexGapCoveragePct = Math.min(100, Math.round(estimatedFlexKw / selectedNeighborhood.peakGapKw * 100));
  const residualNeighborhoodGapKw = Math.max(0, selectedNeighborhood.peakGapKw - estimatedFlexKw);
  const monthlyBillCreditPool = enrolledHomeCount * billCreditRupees;
  const priorityHouseholds = prioritizeAccess ? Math.round(enrolledHomeCount * selectedNeighborhood.lowIncomePriorityPct / 100) : 0;
  const totalPilotHomes = neighborhoods.reduce((sum, item) => sum + item.homes, 0);
  const totalPilotBusinesses = neighborhoods.reduce((sum, item) => sum + item.businesses, 0);
  const totalPotentialFlexKw = neighborhoods.reduce((sum, item) => sum + item.batteryKw + item.homes * 0.75 + item.businesses * 2.5, 0);
  const chartData = useMemo(() => buildChart(range, region, tick), [range, region, tick]);
  const dailyScenario = useMemo(() => buildChart("24h", region, tick), [region, tick]);
  const renewablePeakPoint = dailyScenario.reduce((peak, point) => point.solar + point.wind > peak.solar + peak.wind ? point : peak, dailyScenario[0]);
  const peakRamp = dailyScenario.slice(1).reduce((peak, point, index) => {
    const previous = dailyScenario[index];
    const rampPerHour = ((point.demand - point.solar - point.wind) - (previous.demand - previous.solar - previous.wind)) / 2;
    return rampPerHour > peak.rate ? { rate: rampPerHour, time: point.label } : peak;
  }, { rate: 0, time: "18:00" });
  const activeAlerts = alerts.filter((item) => !acknowledged.includes(item.id));
  const filteredFeeders = region.feeders.filter((item) => `${item.name} ${item.id} ${item.substation}`.toLowerCase().includes(searchText.toLowerCase()));

  useEffect(() => {
    document.title = `${page[0].toUpperCase()}${page.slice(1)} · ${regionName} · GridPulse`;
  }, [page, regionName]);

  useEffect(() => {
    if (!isLive) return;
    const timer = window.setInterval(() => {
      setTick((current) => current + 1);
      setLastUpdated(new Date());
    }, 12000);
    return () => window.clearInterval(timer);
  }, [isLive]);

  const refresh = () => {
    setTick((current) => current + 1);
    setLastUpdated(new Date());
    toast.success("Demo telemetry refreshed", { description: "Synthetic feeder readings and forecast have been recalculated." });
  };

  const queueAction = (id: string, label: string) => {
    setQueuedActions((current) => current.includes(id) ? current : [...current, id]);
    toast.success("Action added to operator queue", { description: `${label} · simulation only, not sent to a live grid.` });
  };

  const acknowledgeAlert = (id: string) => {
    setAcknowledged((current) => current.includes(id) ? current : [...current, id]);
    toast.success("Alert acknowledged", { description: "The item is now marked as reviewed in this demo." });
  };

  const exportCsv = () => {
    const csv = [
      ["Feeder ID", "Feeder", "Substation", "Renewable share (%)", "Deviation (%)", "Stress risk", "Status"],
      ...region.feeders.map((item) => [item.id, item.name, item.substation, item.renewable, item.deviation.toFixed(1), item.risk, item.status]),
    ].map((line) => line.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `gridpulse-${region.name.toLowerCase().replaceAll(" ", "-")}-demo.csv`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast.success("Feeder report exported", { description: "Your synthetic demo CSV has been downloaded." });
  };

  const openPage = (next: PageKey) => {
    setPage(next);
    const route = next === "overview" ? `${window.location.pathname}${window.location.search}` : `${window.location.pathname}${window.location.search}#${next}`;
    window.history.replaceState(null, "", route);
    setMobileMenuOpen(false);
    if (next !== "feeders") setSelectedFeeder(null);
  };

  const selectRegion = (value: string) => {
    setRegionName(value);
    setSelectedFeeder(null);
    setSearchText("");
    setScenarioRun(false);
    const nextRegion = regions.find((item) => item.name === value) ?? regions[0];
    setSelectedNeighborhoodId(nextRegion.feeders[0].id);
    const firstNeighborhood = buildNeighborhoodProfiles(nextRegion)[0];
    setBatteryDispatchKw(Math.round((firstNeighborhood?.batteryKw ?? 0) * 0.6 / 10) * 10);
  };

  const selectNeighborhood = (feederId: string) => {
    const profile = neighborhoods.find((item) => item.feeder.id === feederId);
    if (!profile) return;
    setSelectedNeighborhoodId(feederId);
    setBatteryDispatchKw(Math.round(profile.batteryKw * 0.6 / 10) * 10);
  };

  const pageInfo = pageMeta[page];

  useEffect(() => {
    try {
      localStorage.setItem("gridpulse:ack", JSON.stringify(acknowledged));
    } catch {
      // Storage can be unavailable; acknowledgements then last for this visit only.
    }
  }, [acknowledged]);

  useEffect(() => {
    const url = new URL(window.location.href);
    url.searchParams.set("region", regionName);
    window.history.replaceState(window.history.state, "", url);
  }, [regionName, page]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (event.ctrlKey || event.metaKey || event.altKey || target.closest("input, select, textarea")) return;
      if (event.key === "/") {
        event.preventDefault();
        document.querySelector<HTMLInputElement>('[aria-label="Search feeders"]')?.focus();
        return;
      }
      const item = navItems[Number(event.key) - 1];
      if (item) openPage(item.key);
      else if (event.key.toLowerCase() === "r") refresh();
      else if (event.key.toLowerCase() === "l") setIsLive((live) => !live);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <div className="app-shell">
      <aside className={`sidebar${mobileMenuOpen ? " sidebar-open" : ""}`}>
        <div className="brand-lockup">
          <div className="brand-mark" aria-hidden="true"><span /><span /><span /></div>
          <div className="brand-copy"><strong>gridpulse<span>®</span></strong><small>RELIABILITY CONSOLE</small></div>
          <button className="mobile-close" onClick={() => setMobileMenuOpen(false)} aria-label="Close navigation"><X size={18} /></button>
        </div>
        <div className="sidebar-context"><span className="context-light" /> INDIA GRID <span className="context-sep">/</span> DEMO ENVIRONMENT</div>
        <div className="nav-caption">OPERATIONS</div>
        <nav className="main-nav" aria-label="Main navigation">
          {navItems.map(({ key, label, icon: Icon, count }) => (
            <button key={key} className={`nav-item${page === key ? " nav-active" : ""}`} onClick={() => openPage(key)}>
              <Icon size={17} strokeWidth={1.8} /><span>{label}</span>{count !== undefined && activeAlerts.length > 0 && <b className="nav-count">{activeAlerts.length}</b>}
            </button>
          ))}
        </nav>
        <div className="nav-caption network-caption">NETWORKS</div>
        <button className="network-select" onClick={() => openPage("feeders")}>
          <div className="network-symbol"><MapPin size={15} /></div>
          <span><b>{region.name} SLDC</b><small>{region.remc}</small></span><ChevronDown size={14} className="network-chevron" />
        </button>
        <div className="sidebar-spacer" />
        <div className="sidebar-bottom">
          <div className="simulation-card">
            <div className="simulation-top"><span className="sim-icon"><Command size={14} /></span><span>PROTOTYPE MODE</span><span className="simulation-dot" /></div>
            <p>Synthetic feeder data.<br />No live grid connection.</p>
            <div className="sim-progress"><i /></div>
            <span className="sim-foot">FORECAST ENGINE <b>READY</b></span>
          </div>
          <button className="side-help" onClick={() => toast("GridPulse prototype", { description: "A research-led concept for forecast, stress detection, and operator recommendations." })}><CircleHelp size={16} /> Help & methodology <ArrowRight size={14} /></button>
          <div className="operator-row"><div className="operator-avatar">MK</div><span><b>Mira Kulkarni</b><small>System operator</small></span><MoreHorizontal size={17} /></div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button className="mobile-menu" onClick={() => setMobileMenuOpen(true)} aria-label="Open navigation"><Menu size={20} /></button>
            <div className="breadcrumbs"><span>India Grid</span><ChevronRight size={14} /><b>{region.name} SLDC</b></div>
          </div>
          <div className="topbar-right">
            <div className="data-mode"><span className="data-mode-dot" /> SYNTHETIC DEMO DATA</div>
            <div className="top-divider" />
            <span className="updated-label">Updated {lastUpdated.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}</span>
            <button className="icon-button refresh-button" onClick={refresh} aria-label="Refresh demo data"><RefreshCw size={15} /></button>
            <button className="icon-button export-button" onClick={exportCsv} aria-label="Export feeder report"><Download size={15} /></button>
          </div>
        </header>

        <div className="content-wrap">
          <div className="page-heading">
            <div>
              <div className="page-eyebrow"><span className="crumb-line" />{pageInfo.eyebrow}<span className="eyebrow-date">SAT · 26 SEP 2026</span></div>
              <h1>{pageInfo.title}</h1>
              <p className="page-description">{pageInfo.description}</p>
            </div>
            <div className="heading-controls">
              <label className="region-select-wrap" htmlFor="region-select"><MapPin size={14} /><select id="region-select" value={region.name} onChange={(event) => selectRegion(event.target.value)}>{regions.map((item) => <option key={item.name} value={item.name}>{item.name}</option>)}</select><ChevronDown size={13} /></label>
              <button className={`live-control${isLive ? " live-on" : ""}`} onClick={() => setIsLive((current) => !current)}><span className="live-dot" />{isLive ? "Live demo" : "Paused"}</button>
            </div>
          </div>

          {page === "overview" && (
            <>
              <section className="challenge-strip">
                <div className="challenge-copy"><div className="panel-kicker"><span className="eyebrow-dot" />YUVA YODHA · CHALLENGE 03</div><h2>Flexibility, shared by the neighbourhood.</h2><p>Bridge renewable gaps with a feeder forecast, shared storage, and voluntary load shifting—while keeping the plan affordable and visible to the DISCOM.</p></div>
                <div className="challenge-steps"><div><span>01 · FORECAST</span><b>Find the local gap</b></div><div><span>02 · COORDINATE</span><b>Offer opt-in flexibility</b></div><div><span>03 · SUPPORT</span><b>Send a feeder signal</b></div></div>
              </section>
              <div className="kpi-grid">
                <article className="kpi-card">
                  <div className="kpi-top"><span className="kpi-label">ANNUAL RE SHARE · RESEARCH</span><span className="kpi-icon kpi-green"><Leaf size={16} /></span></div>
                  <div className="kpi-value">{region.renewableShare.toFixed(1)}<small>%</small><span className="kpi-trend trend-up"><ArrowUpRight size={13} /> 2.6%</span></div>
                  <div className="kpi-bottom"><span>brief benchmark · approximate</span><Sparkline color="#6d9b51" values={[12, 15, 11, 18, 16, 22, 19, 24]} /></div>
                </article>
                <article className="kpi-card">
                  <div className="kpi-top"><span className="kpi-label">FLEXIBLE CAPACITY · SCREENED</span><span className="kpi-icon kpi-blue"><BatteryCharging size={16} /></span></div>
                  <div className="kpi-value">{(totalPotentialFlexKw / 1000).toFixed(1)}<small> MW</small></div>
                  <div className="kpi-bottom"><span>potential · not yet enrolled</span><Sparkline color="#6599a1" values={[14, 17, 16, 18, 16, 20, 21, 23]} /></div>
                </article>
                <article className="kpi-card">
                  <div className="kpi-top"><span className="kpi-label">PILOT COMMUNITY FOOTPRINT</span><span className="kpi-icon kpi-amber"><Users size={16} /></span></div>
                  <div className="kpi-value">{totalPilotHomes.toLocaleString("en-IN")}<small> homes</small></div>
                  <div className="kpi-bottom"><span>{totalPilotBusinesses} local businesses · four feeder clusters</span><Sparkline color="#ce9853" values={[22, 18, 21, 17, 19, 14, 16, 11]} /></div>
                </article>
                <article className="kpi-card kpi-card-last">
                  <div className="kpi-top"><span className="kpi-label">STRESS EVENTS · 30 MIN</span><span className="kpi-icon kpi-red"><AlertTriangle size={16} /></span></div>
                  <div className="kpi-value">{region.stress.toString().padStart(2, "0")}<span className="kpi-trend trend-watch"><span className="status-dot" /> 1 high priority</span></div>
                  <div className="kpi-bottom"><span>across 4 monitored feeders</span><Sparkline color="#cb7667" values={[9, 8, 9, 14, 12, 18, 16, 19]} /></div>
                </article>
              </div>

              <div className="primary-grid">
                <ForecastChart data={chartData} range={range} setRange={setRange} regionName={region.name} compact />
                <section className="panel action-panel neighborhood-brief-panel">
                  <div className="panel-heading action-heading">
                    <div><div className="panel-kicker"><span className="risk-pulse" />LOCAL FLEX PLAN · SYNTHETIC</div><h2>{selectedNeighborhood.feeder.name}</h2></div>
                    <span className="priority-tag"><i /> OPT-IN</span>
                  </div>
                  <label className="neighborhood-select-label">NEIGHBOURHOOD FEEDER<select aria-label="Select a neighborhood feeder" value={selectedNeighborhood.feeder.id} onChange={(event) => selectNeighborhood(event.target.value)}>{neighborhoods.map((item) => <option value={item.feeder.id} key={item.feeder.id}>{item.feeder.name} · {item.feeder.id}</option>)}</select></label>
                  <div className="neighborhood-gap"><span><Clock3 size={13} /> EVENING GAP · {selectedNeighborhood.feeder.time}</span><b>{selectedNeighborhood.peakGapKw} kW</b></div>
                  <div className="flex-summary"><div><span>FLEX OFFERED</span><b>{estimatedFlexKw}<small> kW</small></b></div><div><span>GAP COVERED</span><b>{flexGapCoveragePct}<small>%</small></b></div></div>
                  <div className="flex-coverage-track"><i style={{ width: `${flexGapCoveragePct}%` }} /></div>
                  <div className="plan-brief-foot"><span>{enrolledHomeCount} homes · {enrolledBusinessCount} businesses</span><span>₹{billCreditRupees}/home/mo credit assumption</span></div>
                  <button className="primary-action" onClick={() => openPage("programs")}>Tune neighbourhood plan <ArrowRight size={15} /></button>
                  <p className="simulation-disclaimer"><ShieldCheck size={12} />Illustrative only · voluntary participation · no live dispatch</p>
                </section>
              </div>

              <div className="secondary-grid">
                <section className="panel feeder-panel">
                  <div className="panel-heading table-heading"><div><div className="panel-kicker">NEIGHBOURHOOD VIEW</div><h2>Feeder watchlist <span className="heading-count">04</span></h2></div><button className="text-action" onClick={() => openPage("feeders")}>View network <ArrowRight size={14} /></button></div>
                  <FeederTable rows={region.feeders} onSelect={(feeder) => { setSelectedFeeder(feeder); openPage("feeders"); }} compact />
                  <div className="table-footnote"><span><span className="status-dot status-dot-green" />{region.feeders.filter((f) => f.status === "Stable").length} stable</span><span><span className="status-dot status-dot-amber" />{region.feeders.filter((f) => f.status === "Watch").length} watch</span><span><span className="status-dot status-dot-red" />{region.feeders.filter((f) => f.status === "Critical").length} critical</span></div>
                </section>
                <section className="panel alerts-panel">
                  <div className="panel-heading table-heading"><div><div className="panel-kicker">NEEDS ATTENTION</div><h2>Stress signals <span className="alert-count">{activeAlerts.length}</span></h2></div><button className="icon-button subtle-more" onClick={() => openPage("alerts")} aria-label="Open all alerts"><MoreHorizontal size={18} /></button></div>
                  <div className="mini-alert-list">
                    {activeAlerts.slice(0, 2).map((alert) => <div className="mini-alert" key={alert.id}><span className={`alert-symbol alert-${alert.severity}`}><AlertOctagon size={16} /></span><div className="mini-alert-copy"><b>{alert.title}</b><span>{alert.tag} <i>·</i> {alert.time}</span></div><button aria-label={`Review ${alert.title}`} onClick={() => openPage("alerts")}><ChevronRight size={15} /></button></div>)}
                    {activeAlerts.length === 0 && <div className="empty-alerts"><CheckCircle2 size={20} /><b>All signals reviewed</b><span>No unacknowledged alerts in this demo.</span></div>}
                  </div>
                  <div className="corridor-photo"><img src="/manus-storage/karnataka-solar-park_e682848c.jpg" alt="Aerial view of a utility-scale solar park in Karnataka" /><div className="photo-overlay"><span>FIELD REFERENCE</span><b>Renewable corridors, connected.</b><small>Karnataka PV site · illustrative image</small></div><span className="photo-coordinates">ILLUSTRATIVE SITE</span></div>
                </section>
              </div>
            </>
          )}

          {page === "forecasts" && (
            <>
              <div className="forecast-kpi-row">
                <div className="forecast-insight"><div className="insight-icon insight-solar"><Sun size={17} /></div><div><span>RENEWABLE PEAK · SYNTHETIC</span><b>{renewablePeakPoint.label}</b><small>Solar {renewablePeakPoint.solar} MW · wind {renewablePeakPoint.wind} MW</small></div><div className="insight-value">{renewablePeakPoint.solar + renewablePeakPoint.wind}<small>MW</small></div></div>
                <div className="forecast-insight"><div className="insight-icon insight-ramp"><Activity size={17} /></div><div><span>EVENING NET-LOAD RAMP</span><b>+{Math.round(peakRamp.rate)} MW / hour</b><small>Peak at {peakRamp.time} · demo estimate</small></div><div className="insight-value">{peakRamp.time.slice(0, 2)}<small>:00</small></div></div>
                <div className="forecast-insight"><div className="insight-icon insight-cloud"><CloudSun size={17} /></div><div><span>COMPOUND RISK · 72H</span><b>Scenario watch</b><small>Illustrative low-wind / low-solar event</small></div><div className="risk-meter"><i style={{ width: "54%" }} /></div></div>
              </div>
              <ForecastChart data={chartData} range={range} setRange={setRange} regionName={region.name} />
              <div className="forecast-detail-grid">
                <section className="panel insight-card">
                  <div className="panel-kicker">MODEL CARD · DEMO</div><h2>Designed to connect forecasts to action.</h2><p>This prototype uses deterministic Indian-style time-series curves and region-adjusted scenario factors. No trained forecast model, live weather feed, or utility telemetry is connected. Its rolling response is bounded, MPC-inspired demo logic.</p>
                  <div className="model-chips"><span><i className="model-dot green" />XGBoost / RF · next step</span><span><i className="model-dot blue" />Weather features · planned</span><span><i className="model-dot amber" />±8% illustrative band</span></div>
                  <button className={`outline-action${scenarioRun ? " scenario-done" : ""}`} onClick={() => { setScenarioRun(true); setTick((current) => current + 1); toast.success("Rolling scenario recalculated", { description: `Renewable and demand curves refreshed for ${region.name}.` }); }}>{scenarioRun ? <><Check size={15} /> Scenario refreshed</> : <>Re-run rolling scenario <RefreshCw size={14} /></>}</button>
                </section>
                <section className="panel risk-card">
                  <div className="panel-kicker"><span className="risk-pulse" />ILLUSTRATIVE COMPOUND-RISK SCENARIO</div><div className="risk-card-title"><h2>Low-renewables window</h2><span className="moderate-pill">MODERATE</span></div><p>In this synthetic scenario, wind and solar dip together for two forecast blocks. Storage can time-shift energy; it cannot solve a multi-day supply gap alone.</p><div className="risk-timeline"><div><b>MON</b><span className="risk-bar risk-clear" /></div><div><b>TUE</b><span className="risk-bar risk-low-window" /></div><div><b>WED</b><span className="risk-bar risk-low-window" /></div><div><b>THU</b><span className="risk-bar risk-clear" /></div><div><b>FRI</b><span className="risk-bar risk-clear" /></div><div><b>SAT</b><span className="risk-bar risk-clear" /></div><div><b>SUN</b><span className="risk-bar risk-clear" /></div></div><div className="risk-card-foot"><span><Wind size={13} /> Wind <b>−18%</b></span><span><Sun size={13} /> Solar <b>−12%</b></span><button onClick={() => openPage("alerts")}>View watch <ArrowRight size={13} /></button></div>
                </section>
              </div>
            </>
          )}

          {page === "feeders" && (
            <>
            <Suspense fallback={<p>Loading 3D view…</p>}><Grid3D feeders={region.feeders} onSelect={(feeder) => setSelectedFeeder(feeder as Feeder)} /></Suspense>
            <div className="feeder-page-grid">
              <section className="panel full-feeder-panel">
                <div className="panel-heading table-heading feeder-page-heading"><div><div className="panel-kicker">{region.remc.toUpperCase()}  ·  4 DEMO FEEDERS</div><h2>Feeder-level health</h2><p className="panel-subtitle">Forecast deviation is shown against the synthetic day-ahead schedule.</p></div><div className="table-actions"><label className="search-box"><Search size={15} /><input aria-label="Search feeders" value={searchText} onChange={(event) => setSearchText(event.target.value)} placeholder="Search feeders" />{searchText && <button onClick={() => setSearchText("")} aria-label="Clear search"><X size={14} /></button>}</label><button className="outline-action compact-action" onClick={exportCsv}><Download size={14} /> Export CSV</button></div></div>
                <FeederTable rows={filteredFeeders} onSelect={setSelectedFeeder} />
                {filteredFeeders.length === 0 && <div className="no-results"><Search size={19} /><b>No feeders match “{searchText}”</b><span>Try a feeder ID, substation, or neighbourhood.</span></div>}
                <div className="network-summary"><div><span className="summary-label">TOTAL RE SHARE</span><b>{region.renewableShare.toFixed(1)}%</b></div><div><span className="summary-label">AVG. SCHEDULE DEVIATION</span><b>{averageDeviation(region.feeders).toFixed(1)}%</b></div><div><span className="summary-label">FEEDERS IN WATCH</span><b>{countNotStable(region.feeders)}<small> / {region.feeders.length}</small></b></div><div><span className="summary-label">NEXT STRESS WINDOW</span><b className="summary-window">18:00 – 20:00</b></div></div>
              </section>
              {selectedFeeder ? (
                <section className="panel selected-feeder-card"><div className="selected-feeder-top"><div className="selected-feeder-icon"><GitBranch size={18} /></div><button className="icon-button" onClick={() => setSelectedFeeder(null)} aria-label="Close feeder details"><X size={16} /></button></div><div className="panel-kicker">SELECTED FEEDER · {selectedFeeder.id}</div><h2>{selectedFeeder.name}</h2><p>{selectedFeeder.substation} · {region.name}</p><div className="selected-status"><StatusPill status={selectedFeeder.status} /><span>Peak watch {selectedFeeder.time}</span></div><div className="detail-stats"><div><span>RE share</span><b>{selectedFeeder.renewable}%</b></div><div><span>Schedule deviation</span><b className={selectedFeeder.deviation >= 7 ? "deviation-high" : ""}>{selectedFeeder.deviation.toFixed(1)}%</b></div><div><span>30-minute stress risk</span><b>{selectedFeeder.risk}<small> / 100</small></b></div></div><div className="detail-recommendation"><span className="rec-spark"><Zap size={13} /></span><div><b>{selectedFeeder.status === "Critical" ? "Stage storage before the ramp" : "Monitor rolling forecast"}</b><small>{selectedFeeder.status === "Critical" ? "Indicative response · operator approval required" : "Review again at the next forecast refresh"}</small></div></div><button className="primary-action" onClick={() => queueAction(`feeder-${selectedFeeder.id}`, `Review ${selectedFeeder.name} response`)}>{queuedActions.includes(`feeder-${selectedFeeder.id}`) ? <><Check size={15} /> Added to review queue</> : <>Add to review queue <ArrowRight size={15} /></>}</button></section>
              ) : (
                <section className="panel network-note"><div className="network-note-icon"><GitBranch size={18} /></div><div className="panel-kicker">WHY FEEDER-SCALE?</div><h2>Act where the stress appears.</h2><p>Regional averages can hide a local bottleneck. GridPulse groups forecast deviation and renewable share at feeder level, so an operator can focus a response neighbourhood by neighbourhood.</p><div className="note-callout"><ShieldCheck size={16} /><span>DSM framing: watch forecast-versus-schedule deviation, then validate against applicable CERC rules and live telemetry.</span></div></section>
              )}
            </div>
            </>
          )}

          {page === "alerts" && (
            <div className="alert-page-grid">
              <section className="panel alert-list-panel">
                <div className="panel-heading table-heading"><div><div className="panel-kicker">{activeAlerts.length} OPEN  ·  {acknowledged.length} REVIEWED</div><h2>Forecast-led signals</h2><p className="panel-subtitle">Synthetic alerts surface an event before the indicated stress window.</p></div><span className="model-status"><span className="live-dot" />DEMO RULE ENGINE</span></div>
                <div className="full-alert-list">
                  {alerts.map((alert) => {
                    const done = acknowledged.includes(alert.id);
                    return <article key={alert.id} className={`full-alert${done ? " alert-reviewed" : ""}`}><span className={`alert-symbol alert-${alert.severity}`}><AlertOctagon size={18} /></span><div className="full-alert-main"><div className="full-alert-top"><span className={`severity-label severity-${alert.severity}`}>{alert.severity === "critical" ? "HIGH PRIORITY" : "WATCH"}</span><span className="alert-time"><Clock3 size={13} />{alert.time}</span></div><h3>{alert.title}</h3><p>{alert.description}</p><div className="alert-tags"><span><MapPin size={12} />{alert.tag}</span><span><Activity size={12} />{region.name} · forecast monitor</span></div></div><button className={`alert-review-button${done ? " reviewed-button" : ""}`} onClick={() => done ? setAcknowledged((current) => current.filter((id) => id !== alert.id)) : acknowledgeAlert(alert.id)}>{done ? <><Check size={14} /> Reviewed</> : <>Acknowledge</>}</button></article>;
                  })}
                </div>
              </section>
              <aside className="alert-side-column">
                <section className="panel alert-context-card"><div className="panel-kicker">EVENT CONTEXT</div><h2>Ramp stress is a system signal.</h2><p>Fast net-load changes can leave less time for balancing. These preset synthetic demo scores illustrate how deviation, demand ramp, and local RE share could inform a future early-warning model.</p><div className="signal-legend"><div><span className="legend-box legend-danger" /><span><b>Critical</b><small>Operator review now</small></span></div><div><span className="legend-box legend-warning" /><span><b>Watch</b><small>Re-check next forecast</small></span></div><div><span className="legend-box legend-safe" /><span><b>Stable</b><small>Within demo threshold</small></span></div></div></section>
                <section className="panel alignment-card"><div className="alignment-symbol"><ShieldCheck size={18} /></div><div className="panel-kicker">REGULATORY FIT</div><h2>Forecast vs. schedule.</h2><p>Deviation watch mirrors India's Forecasting & Scheduling and Deviation Settlement Mechanism concepts; it is not a DSM calculation or compliance determination.</p><button className="text-action" onClick={() => toast("DSM alignment", { description: "Conceptual framing only. Validate thresholds, settlement rules, and applicable CERC orders with the responsible operator." })}>Read methodology <ArrowRight size={13} /></button></section>
              </aside>
            </div>
          )}

          {page === "programs" && <NeighborhoodPlanner
            regionName={region.name}
            neighborhoods={neighborhoods}
            selectedNeighborhood={selectedNeighborhood}
            onSelectNeighborhood={selectNeighborhood}
            enrollmentPct={enrollmentPct}
            onEnrollmentChange={setEnrollmentPct}
            batteryDispatchKw={batteryDispatchKw}
            onBatteryChange={setBatteryDispatchKw}
            loadShiftPct={loadShiftPct}
            onLoadShiftChange={setLoadShiftPct}
            billCreditRupees={billCreditRupees}
            onBillCreditChange={setBillCreditRupees}
            prioritizeAccess={prioritizeAccess}
            onPrioritizeAccessChange={setPrioritizeAccess}
            protectEssentialLoads={protectEssentialLoads}
            onProtectEssentialLoadsChange={setProtectEssentialLoads}
            enrolledHomeCount={enrolledHomeCount}
            enrolledBusinessCount={enrolledBusinessCount}
            demandResponseKw={demandResponseKw}
            estimatedFlexKw={estimatedFlexKw}
            flexGapCoveragePct={flexGapCoveragePct}
            residualNeighborhoodGapKw={residualNeighborhoodGapKw}
            monthlyBillCreditPool={monthlyBillCreditPool}
            priorityHouseholds={priorityHouseholds}
            queued={queuedActions.includes(`pilot-${selectedNeighborhood.feeder.id}`)}
            onQueue={() => queueAction(`pilot-${selectedNeighborhood.feeder.id}`, `Draft neighbourhood pilot signal · ${selectedNeighborhood.feeder.id}`)}
          />}

          <footer className="page-footer"><span><span className="footer-mark">g</span> GRIDPULSE <span className="footer-divider">/</span> CHALLENGE 03</span><span>Synthetic demonstration only · Not for dispatch, settlement, or operational control</span><button onClick={() => toast("Prototype methodology", { description: "Synthetic feeder + weather scenario. No live NSRDB, SLDC, REMC, or smart-meter data connected." })}>Methodology <ArrowRight size={12} /></button></footer>
        </div>
      </main>
    </div>
  );
}

export default App;
