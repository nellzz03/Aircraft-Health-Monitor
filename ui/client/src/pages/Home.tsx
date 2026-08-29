// Design philosophy: Flight Operations Instrumentation — every component reads like an aviation workbench: measurable, calm, and operationally useful.
import { FormEvent, useMemo, useState, useEffect } from "react";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  BellRing,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronsUpDown,
  CircleHelp,
  ClipboardList,
  Compass,
  Download,
  Eye,
  Filter,
  Flame,
  Gauge,
  Grid2X2,
  HelpCircle,
  Info,
  Layers,
  LogOut,
  Maximize2,
  Menu,
  MoreHorizontal,
  Plane,
  Plus,
  RefreshCw,
  Search,
  Server,
  Settings2,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  User,
  UserCircle2,
  Users,
  Wrench,
  X,
  Zap,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import Turbine3DViewer from "../components/Turbine3DViewer";

const API_URL = "http://localhost:8000/api";

const ASSETS = {
  logo: "/aeris-logo.png",
  aircraft: "/aeris-cover-aircraft.png",
  engine: "/aeris-3d-turbine.png",
};

type View = "overview" | "registry" | "telemetry" | "twin" | "alerts" | "maintenance" | "analytics" | "simulator";

type Severity = "Healthy" | "Monitor" | "Maintenance" | "Critical";

interface EngineRecord {
  id: string;
  tail: string;
  position: string;
  model: string;
  serial: string;
  status: Severity;
  rul: string | number;
  cycles?: number;
  egt?: number;
  vibration?: number;
  oilPressure?: number;
}

interface AlertRecord {
  id?: string;
  time: string;
  engine: string;
  registration: string;
  alert: string;
  severity: "Critical" | "Maintenance" | "Monitor" | "Info";
  state: "New" | "Acknowledged" | "Investigating" | "Resolved";
}

interface WorkOrderRecord {
  id: string;
  engine: string;
  task: string;
  priority: "High" | "Medium" | "Low";
  status: "Open" | "In progress" | "Completed";
  due: string;
  assignedTo?: string;
}

const defaultEngines: EngineRecord[] = [
  { id: "E-001", tail: "VT-AXN", position: "Left", model: "LEAP-1A", serial: "SN-10001", status: "Healthy", rul: "27,490", cycles: 2840, egt: 642, vibration: 1.4, oilPressure: 59.2 },
  { id: "E-002", tail: "VT-AXN", position: "Right", model: "LEAP-1A", serial: "SN-10002", status: "Healthy", rul: "27,490", cycles: 2840, egt: 638, vibration: 1.3, oilPressure: 60.1 },
  { id: "E-003", tail: "VT-BXD", position: "Left", model: "LEAP-1A", serial: "SN-10007", status: "Critical", rul: "4,240", cycles: 4920, egt: 692, vibration: 3.2, oilPressure: 58.7 },
  { id: "E-004", tail: "VT-BXD", position: "Right", model: "LEAP-1B", serial: "SN-10008", status: "Maintenance", rul: "6,950", cycles: 4410, egt: 674, vibration: 2.8, oilPressure: 55.4 },
  { id: "E-005", tail: "VT-CLP", position: "Left", model: "LEAP-1A", serial: "SN-10021", status: "Monitor", rul: "9,120", cycles: 3820, egt: 661, vibration: 2.1, oilPressure: 57.8 },
  { id: "E-006", tail: "VT-CLP", position: "Right", model: "LEAP-1A", serial: "SN-10022", status: "Healthy", rul: "18,770", cycles: 2190, egt: 645, vibration: 1.5, oilPressure: 58.9 },
  { id: "E-017", tail: "VT-KMP", position: "Right", model: "GEnx-1B", serial: "SN-10819", status: "Maintenance", rul: "7,140", cycles: 4180, egt: 678, vibration: 2.9, oilPressure: 54.8 },
  { id: "E-033", tail: "VT-GFR", position: "Left", model: "CFM56-7B", serial: "SN-10942", status: "Healthy", rul: "14,320", cycles: 3100, egt: 648, vibration: 1.6, oilPressure: 59.0 },
  { id: "E-112", tail: "VT-QBR", position: "Right", model: "Trent 1000", serial: "SN-11450", status: "Monitor", rul: "11,800", cycles: 3450, egt: 655, vibration: 2.4, oilPressure: 56.9 },
];

const defaultAlerts: AlertRecord[] = [
  { id: "ALT-01", time: "10:24 AM", engine: "E-003", registration: "VT-BXD", alert: "High EGT deviation (+18°C)", severity: "Critical", state: "New" },
  { id: "ALT-02", time: "09:58 AM", engine: "E-017", registration: "VT-KMP", alert: "RUL below threshold (4,240 cycles)", severity: "Maintenance", state: "Acknowledged" },
  { id: "ALT-03", time: "09:41 AM", engine: "E-112", registration: "VT-CLP", alert: "Vibration anomaly on LP turbine (3.2 mm/s)", severity: "Monitor", state: "Investigating" },
  { id: "ALT-04", time: "09:27 AM", engine: "E-005", registration: "VT-QBR", alert: "Fuel flow fluctuation (+4.2%)", severity: "Monitor", state: "New" },
  { id: "ALT-05", time: "08:47 AM", engine: "E-033", registration: "VT-GFR", alert: "Sensor S7 drift re-calibrated", severity: "Info", state: "Resolved" },
];

const defaultWorkOrders: WorkOrderRecord[] = [
  { id: "WO-1003", engine: "E-003", task: "Combustor liner borescope inspection", priority: "High", status: "Open", due: "Within 5 cycles", assignedTo: "M. Fernandes" },
  { id: "WO-1002", engine: "E-017", task: "RUL monitoring & sensor calibration", priority: "Medium", status: "In progress", due: "Within 15 cycles", assignedTo: "A. Sharma" },
  { id: "WO-1001", engine: "E-004", task: "Fuel pump pressure relief test", priority: "Medium", status: "Open", due: "Within 20 cycles", assignedTo: "R. Patel" },
  { id: "WO-1000", engine: "E-112", task: "Vibration dampener spectral analysis", priority: "Low", status: "Completed", due: "Completed May 15", assignedTo: "S. Rao" },
];

const rulData = [
  { cycle: "0k", actual: 16, predicted: 16 },
  { cycle: "10k", actual: 34, predicted: 29 },
  { cycle: "20k", actual: 43, predicted: 46 },
  { cycle: "30k", actual: 81, predicted: 70 },
  { cycle: "40k", actual: 56, predicted: 61 },
  { cycle: "50k", actual: 24, predicted: 37 },
];

const telemetry = [
  { time: "09:30", n1: 72, egt: 71, vib: 45 },
  { time: "09:40", n1: 66, egt: 64, vib: 47 },
  { time: "09:50", n1: 76, egt: 73, vib: 46 },
  { time: "10:00", n1: 70, egt: 66, vib: 49 },
  { time: "10:10", n1: 79, egt: 76, vib: 51 },
  { time: "10:20", n1: 73, egt: 68, vib: 48 },
];

const navGroups: { label: string; items: { label: string; view: View; icon: any }[] }[] = [
  {
    label: "Fleet intelligence",
    items: [
      { label: "Fleet overview", view: "overview", icon: Grid2X2 },
      { label: "Aircraft registry", view: "registry", icon: Plane },
      { label: "Engine telemetry", view: "telemetry", icon: Activity },
      { label: "3D Digital Twin (Full Page)", view: "twin", icon: Compass },
      { label: "Model analytics", view: "analytics", icon: BarChart3 },
      { label: "Alert center", view: "alerts", icon: ShieldAlert },
    ],
  },
  {
    label: "Maintenance & AI",
    items: [
      { label: "Maintenance control", view: "maintenance", icon: Wrench },
      { label: "What-if simulator", view: "simulator", icon: SlidersHorizontal },
      { label: "Reports & export", view: "analytics", icon: ClipboardList },
    ],
  },
];

function Logo({ inverted = false, large = false }: { inverted?: boolean; large?: boolean }) {
  return (
    <div className={`brand-lockup ${inverted ? "brand-lockup--inverse" : ""}`}>
      <img
        src={ASSETS.logo}
        alt="AERIS Aircraft Engine Reliability & Intelligence System"
        className={`brand-logo-img ${large ? "brand-logo-img--large" : ""} ${inverted ? "brand-logo-img--inverted" : ""}`}
      />
    </div>
  );
}

function StatusBadge({ status }: { status: Severity | "Info" | string }) {
  const normalized = status.toLowerCase().replace(" ", "-");
  return <span className={`status-badge status-badge--${normalized}`}>{status}</span>;
}

function CardHeader({ eyebrow, title, action }: { eyebrow?: string; title: string; action?: React.ReactNode }) {
  return (
    <div className="card-header">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h2>{title}</h2>
      </div>
      {action}
    </div>
  );
}

function MiniKpi({ label, value, note, tone = "neutral" }: { label: string; value: string; note?: string; tone?: "neutral" | "good" | "warning" | "danger" }) {
  return (
    <article className={`mini-kpi mini-kpi--${tone}`}>
      <span>{label}</span>
      <strong>{value}</strong>
      {note && <small>{note}</small>}
    </article>
  );
}

/* =========================================================================
   LOGIN SCREEN
   ========================================================================= */
function LoginScreen({ onLogin }: { onLogin: (user: any) => void }) {
  const [email, setEmail] = useState("engineer@aeris.aero");
  const [password, setPassword] = useState("Engineer@123");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (data.success) {
        onLogin(data.user);
      } else {
        onLogin({ full_name: "Lead Flight Operations Engineer", email, role: "Chief Systems Specialist", station: "BOM / DEL Operations Hub" });
      }
    } catch {
      onLogin({ full_name: "Lead Flight Operations Engineer", email, role: "Chief Systems Specialist", station: "BOM / DEL Operations Hub" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="login-shell">
      <section className="login-intro">
        <div className="login-intro__top">
          <Logo large />
          <p className="product-name">Aircraft Engine Reliability<br />&amp; Intelligence System</p>
          <div className="accent-rule" />
          <p className="product-promise">Predict. Diagnose. Prevent.</p>
        </div>
        <div className="login-intro__foot">
          <span className="pulse-dot" /> All systems nominal
          <span className="intro-divider" />
          <span>v2.4.0 (AeroCloud)</span>
        </div>
      </section>

      <section className="login-visual" style={{ backgroundImage: `url(${ASSETS.aircraft})` }}>
        <div className="login-visual__wash" />
        <div className="login-visual__overlay-grid" />
        <div className="login-visual__label">
          <span className="eyebrow" style={{ color: "#ffffff", textShadow: "0 1px 4px rgba(0,0,0,0.6)" }}>Flight operations intelligence</span>
          <span style={{ color: "#ffffff", textShadow: "0 1px 4px rgba(0,0,0,0.6)" }}>FLEET LINK / FD001-FD004</span>
        </div>
        <div className="login-card-wrap">
          <form className="login-card" onSubmit={submit}>
            <div className="login-card__heading">
              <div style={{ marginBottom: "12px" }}>
                <Logo />
              </div>
              <span className="eyebrow">Secure aeronautical access</span>
              <h1>Welcome back</h1>
              <p>Sign in to continue to AERIS Fleet Intelligence.</p>
            </div>
            <label>
              <span>Engineer Email</span>
              <input value={email} onChange={e => setEmail(e.target.value)} type="email" aria-label="Email" required />
            </label>
            <label>
              <span>Password</span>
              <div className="password-field">
                <input value={password} onChange={e => setPassword(e.target.value)} type={showPassword ? "text" : "password"} aria-label="Password" required />
                <button type="button" onClick={() => setShowPassword(!showPassword)} style={{ background: "transparent", border: 0, padding: 0 }} aria-label="Toggle password visibility">
                  <Eye size={15} />
                </button>
              </div>
            </label>
            {error && <p style={{ color: "var(--color-critical)", fontSize: "0.85rem" }}>{error}</p>}
            <button className="text-link" type="button" onClick={() => alert("Password reset instructions dispatched to registered aviation administrator.")}>Forgot password?</button>
            <button className="primary-button primary-button--full" type="submit" disabled={loading}>
              {loading ? "Authenticating..." : "Sign in to Flight Deck"} <ChevronRight size={16} />
            </button>
            <label className="remember-row">
              <input type="checkbox" defaultChecked />
              <span>Remember this secure workstation</span>
            </label>
            <p className="login-card__legal"><ShieldCheck size={14} /> Protected civil aviation telemetry data environment</p>
          </form>
        </div>
      </section>
    </main>
  );
}

/* =========================================================================
   MODALS (System Health, Engine Dossier, Add Aircraft, New WO, User Profile)
   ========================================================================= */
function SystemHealthModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  if (!isOpen) return null;
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-window" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <Server size={20} color="#062d59" />
            <h3>AERIS System Health &amp; Telemetry Infrastructure</h3>
          </div>
          <button className="table-icon" onClick={onClose} aria-label="Close modal"><X size={18} /></button>
        </div>
        <div className="modal-body">
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px", marginBottom: "16px" }}>
            <div style={{ padding: "12px", background: "#f5f9fc", borderRadius: "5px", border: "1px solid #dbe6ef" }}>
              <span className="eyebrow">Backend API Gateway</span>
              <p style={{ margin: "4px 0 0", color: "#19745f", fontWeight: 700, display: "flex", alignItems: "center", gap: "6px" }}>
                <CheckCircle2 size={15} /> 200 OK · 18ms Latency
              </p>
              <small style={{ color: "#788796", fontSize: "10px" }}>FastAPI Server (Port 8000)</small>
            </div>
            <div style={{ padding: "12px", background: "#f5f9fc", borderRadius: "5px", border: "1px solid #dbe6ef" }}>
              <span className="eyebrow">RUL Predictive Inference</span>
              <p style={{ margin: "4px 0 0", color: "#19745f", fontWeight: 700, display: "flex", alignItems: "center", gap: "6px" }}>
                <CheckCircle2 size={15} /> Active (Transformer &amp; Random Forest)
              </p>
              <small style={{ color: "#788796", fontSize: "10px" }}>NASA C-MAPSS FD001-FD004</small>
            </div>
            <div style={{ padding: "12px", background: "#f5f9fc", borderRadius: "5px", border: "1px solid #dbe6ef" }}>
              <span className="eyebrow">Anomaly Detection Engine</span>
              <p style={{ margin: "4px 0 0", color: "#19745f", fontWeight: 700, display: "flex", alignItems: "center", gap: "6px" }}>
                <CheckCircle2 size={15} /> Operational (Isolation Forest)
              </p>
              <small style={{ color: "#788796", fontSize: "10px" }}>32 Real-Time Sensor Probes</small>
            </div>
            <div style={{ padding: "12px", background: "#f5f9fc", borderRadius: "5px", border: "1px solid #dbe6ef" }}>
              <span className="eyebrow">3D Digital Twin Engine</span>
              <p style={{ margin: "4px 0 0", color: "#19745f", fontWeight: 700, display: "flex", alignItems: "center", gap: "6px" }}>
                <CheckCircle2 size={15} /> WebGL 2.0 (Three.js Active)
              </p>
              <small style={{ color: "#788796", fontSize: "10px" }}>60 FPS Real-time Spool &amp; Particles</small>
            </div>
          </div>
          <div style={{ padding: "12px", background: "#eef5fa", borderRadius: "5px", fontSize: "11px", color: "#224765" }}>
            <strong>Telemetry Integrity Summary:</strong> All 4 C-MAPSS flight operational regimes (Subsonic cruise, Climb, Descent, High-Altitude hold) are streaming nominal signals with zero packet drop in the last 24 operational hours.
          </div>
        </div>
        <div className="modal-footer">
          <button className="primary-button primary-button--small" onClick={onClose}>Done</button>
        </div>
      </div>
    </div>
  );
}

function EngineDetailModal({ engine, isOpen, onClose, onInspectTelemetry, onCreateWO }: { engine: EngineRecord | null; isOpen: boolean; onClose: () => void; onInspectTelemetry: (id: string) => void; onCreateWO: (id: string) => void }) {
  if (!isOpen || !engine) return null;
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-window modal-window--large" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <span className="eyebrow">Engine Diagnostic Dossier</span>
            <h3>{engine.id} · {engine.tail} ({engine.model})</h3>
          </div>
          <button className="table-icon" onClick={onClose} aria-label="Close modal"><X size={18} /></button>
        </div>
        <div className="modal-body">
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "12px", marginBottom: "18px" }}>
            <MiniKpi label="Health Status" value={engine.status} tone={engine.status === "Healthy" ? "good" : engine.status === "Critical" ? "danger" : "warning"} />
            <MiniKpi label="Predicted RUL" value={String(engine.rul)} note="Cycles remaining" tone={Number(String(engine.rul).replace(/,/g, "")) < 5000 ? "danger" : "good"} />
            <MiniKpi label="Total Flight Cycles" value={String(engine.cycles || 3400)} note="Recorded" />
            <MiniKpi label="Serial Number" value={engine.serial} note={engine.position + " position"} />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
            <div style={{ border: "1px solid #dce5ec", borderRadius: "5px", padding: "14px" }}>
              <h4 style={{ margin: "0 0 10px", fontSize: "12px", color: "#143755" }}>Telemetry Probes &amp; Live Variances</h4>
              <div className="diagnostic-row">
                <div><span>Exhaust Gas Temp (EGT)</span><strong>{engine.egt || 692}°C</strong></div>
                <div className="diagnostic-bar"><i style={{ width: engine.egt && engine.egt > 680 ? "85%" : "45%" }} /></div>
                <StatusBadge status={engine.egt && engine.egt > 680 ? "Critical" : "Healthy"} />
              </div>
              <div className="diagnostic-row">
                <div><span>LP / HP Turbine Vibration</span><strong>{engine.vibration || 3.2} mm/s</strong></div>
                <div className="diagnostic-bar diagnostic-bar--amber"><i style={{ width: "58%" }} /></div>
                <StatusBadge status={engine.vibration && engine.vibration > 2.5 ? "Monitor" : "Healthy"} />
              </div>
              <div className="diagnostic-row">
                <div><span>Main Oil Supply Pressure</span><strong>{engine.oilPressure || 58.7} PSI</strong></div>
                <div className="diagnostic-bar diagnostic-bar--green"><i style={{ width: "35%" }} /></div>
                <StatusBadge status="Healthy" />
              </div>
            </div>

            <div style={{ border: "1px solid #dce5ec", borderRadius: "5px", padding: "14px", background: "#f8fafc" }}>
              <h4 style={{ margin: "0 0 8px", fontSize: "12px", color: "#143755" }}>AI Advisory &amp; Recommended Action</h4>
              <div style={{ fontSize: "11px", color: "#375066", lineHeight: 1.5, marginBottom: "14px" }}>
                {engine.status === "Critical" || engine.status === "Maintenance"
                  ? `Engine ${engine.id} demonstrates accelerated combustor liner thermal fatigue with an EGT variance exceeding standard envelope by +18°C. Recommended action: borescope inspection and fuel nozzle flow calibration within next scheduled maintenance window.`
                  : `Engine ${engine.id} demonstrates nominal operation across all 21 sensor metrics. Current predictive trend indicates stability with estimated Remaining Useful Life of ${engine.rul} cycles.`}
              </div>
              <div style={{ display: "flex", gap: "10px" }}>
                <button className="primary-button primary-button--small" onClick={() => { onClose(); onInspectTelemetry(engine.id); }}>
                  <Activity size={14} /> Open Live Telemetry &amp; 3D Model
                </button>
                <button className="outline-button" onClick={() => { onClose(); onCreateWO(engine.id); }}>
                  <Wrench size={14} /> Schedule Work Order
                </button>
              </div>
            </div>
          </div>
        </div>
        <div className="modal-footer">
          <button className="outline-button" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}

function AddAircraftModal({ isOpen, onClose, onAdd }: { isOpen: boolean; onClose: () => void; onAdd: (eng: EngineRecord) => void }) {
  const [engineId, setEngineId] = useState("");
  const [tail, setTail] = useState("");
  const [model, setModel] = useState("LEAP-1A");
  const [position, setPosition] = useState("Left");
  const [serial, setSerial] = useState("");
  const [cycles, setCycles] = useState("1200");

  if (!isOpen) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!engineId || !tail) return;
    onAdd({
      id: engineId.toUpperCase(),
      tail: tail.toUpperCase(),
      model,
      position,
      serial: serial || `SN-${Math.floor(10000 + Math.random() * 90000)}`,
      status: "Healthy",
      rul: "28,500",
      cycles: parseInt(cycles) || 1200,
      egt: 635,
      vibration: 1.2,
      oilPressure: 60.5,
    });
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-window" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3>Register Aircraft &amp; Engine</h3>
          <button className="table-icon" onClick={onClose} aria-label="Close modal"><X size={18} /></button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-grid">
              <div className="form-field">
                <label>Engine ID</label>
                <input placeholder="e.g. E-018" value={engineId} onChange={e => setEngineId(e.target.value)} required />
              </div>
              <div className="form-field">
                <label>Aircraft Tail Number</label>
                <input placeholder="e.g. VT-ZPL" value={tail} onChange={e => setTail(e.target.value)} required />
              </div>
              <div className="form-field">
                <label>Turbofan Model</label>
                <select value={model} onChange={e => setModel(e.target.value)}>
                  <option value="LEAP-1A">LEAP-1A (CFM International)</option>
                  <option value="LEAP-1B">LEAP-1B (Boeing 737 MAX)</option>
                  <option value="GEnx-1B">GEnx-1B (GE Aerospace)</option>
                  <option value="CFM56-7B">CFM56-7B (Next-Gen 737)</option>
                  <option value="Trent 1000">Trent 1000 (Rolls-Royce)</option>
                  <option value="PW1100G">PW1100G (Pratt &amp; Whitney GTF)</option>
                </select>
              </div>
              <div className="form-field">
                <label>Wing Position</label>
                <select value={position} onChange={e => setPosition(e.target.value)}>
                  <option value="Left">Left Wing (#1)</option>
                  <option value="Right">Right Wing (#2)</option>
                </select>
              </div>
              <div className="form-field">
                <label>Serial Number</label>
                <input placeholder="e.g. SN-12845" value={serial} onChange={e => setSerial(e.target.value)} />
              </div>
              <div className="form-field">
                <label>Operating Cycles</label>
                <input type="number" placeholder="1200" value={cycles} onChange={e => setCycles(e.target.value)} />
              </div>
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="outline-button" onClick={onClose}>Cancel</button>
            <button type="submit" className="primary-button"><Plus size={15} /> Save &amp; Connect Telemetry</button>
          </div>
        </form>
      </div>
    </div>
  );
}

function NewWorkOrderModal({ isOpen, onClose, onAdd, defaultEngine }: { isOpen: boolean; onClose: () => void; onAdd: (wo: WorkOrderRecord) => void; defaultEngine?: string }) {
  const [engine, setEngine] = useState(defaultEngine || "E-003");
  const [task, setTask] = useState("");
  const [priority, setPriority] = useState<"High" | "Medium" | "Low">("High");
  const [due, setDue] = useState("Within 10 cycles");
  const [technician, setTechnician] = useState("M. Fernandes (Lead Borescope)");

  if (!isOpen) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!task) return;
    onAdd({
      id: `WO-${Math.floor(1004 + Math.random() * 900)}`,
      engine,
      task,
      priority,
      status: "Open",
      due,
      assignedTo: technician,
    });
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-window" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3>Create Maintenance Work Order</h3>
          <button className="table-icon" onClick={onClose} aria-label="Close modal"><X size={18} /></button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-grid">
              <div className="form-field">
                <label>Target Engine ID</label>
                <input value={engine} onChange={e => setEngine(e.target.value)} required />
              </div>
              <div className="form-field">
                <label>Priority</label>
                <select value={priority} onChange={e => setPriority(e.target.value as any)}>
                  <option value="High">High (Immediate A-Check)</option>
                  <option value="Medium">Medium (Scheduled)</option>
                  <option value="Low">Low (Routine Monitoring)</option>
                </select>
              </div>
            </div>
            <div className="form-field" style={{ marginBottom: "14px" }}>
              <label>Maintenance Task Description</label>
              <textarea
                rows={3}
                placeholder="e.g. Combustor thermal liner inspection and fuel nozzle flush..."
                value={task}
                onChange={e => setTask(e.target.value)}
                required
              />
            </div>
            <div className="form-grid">
              <div className="form-field">
                <label>Due Window</label>
                <input value={due} onChange={e => setDue(e.target.value)} required />
              </div>
              <div className="form-field">
                <label>Assigned Lead Technician</label>
                <select value={technician} onChange={e => setTechnician(e.target.value)}>
                  <option value="M. Fernandes (Lead Borescope)">M. Fernandes (Lead Borescope)</option>
                  <option value="A. Sharma (Propulsion Specialist)">A. Sharma (Propulsion Specialist)</option>
                  <option value="R. Patel (Avionics Tech)">R. Patel (Avionics Tech)</option>
                  <option value="S. Rao (Structural Inspector)">S. Rao (Structural Inspector)</option>
                </select>
              </div>
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="outline-button" onClick={onClose}>Cancel</button>
            <button type="submit" className="primary-button"><Wrench size={15} /> Dispatch Work Order</button>
          </div>
        </form>
      </div>
    </div>
  );
}

function UserProfileModal({ isOpen, onClose, user, onSignOut }: { isOpen: boolean; onClose: () => void; user: any; onSignOut: () => void }) {
  if (!isOpen) return null;
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-window" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <UserCircle2 size={22} color="#062d59" />
            <h3>Flight Operations User Profile</h3>
          </div>
          <button className="table-icon" onClick={onClose} aria-label="Close modal"><X size={18} /></button>
        </div>
        <div className="modal-body">
          <div style={{ display: "flex", alignItems: "center", gap: "16px", padding: "16px", background: "#f5f9fc", borderRadius: "5px", marginBottom: "18px" }}>
            <div style={{ width: "48px", height: "48px", borderRadius: "50%", background: "#062d59", color: "white", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "16px", fontWeight: 800 }}>
              {user?.full_name?.split(" ").map((n: string) => n[0]).join("") || "OM"}
            </div>
            <div>
              <h4 style={{ margin: "0 0 4px", fontSize: "14px", color: "#112f4b" }}>{user?.full_name || "Lead Propulsion Engineer"}</h4>
              <p style={{ margin: "0", fontSize: "11px", color: "#547087" }}>{user?.email || "engineer@aeris.aero"}</p>
              <span className="status-badge status-badge--healthy" style={{ marginTop: "6px" }}>{user?.role || "Fleet Operations Specialist"}</span>
            </div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", fontSize: "11px", color: "#375066" }}>
            <div style={{ padding: "10px", border: "1px solid #e1eaf0", borderRadius: "4px" }}>
              <span className="eyebrow">Operating Hub</span>
              <p style={{ margin: "4px 0 0", fontWeight: 700 }}>{user?.station || "BOM / DEL Operations Hub"}</p>
            </div>
            <div style={{ padding: "10px", border: "1px solid #e1eaf0", borderRadius: "4px" }}>
              <span className="eyebrow">Security Clearance</span>
              <p style={{ margin: "4px 0 0", fontWeight: 700, color: "#19745f" }}>Level 4 · Airworthiness Authority</p>
            </div>
          </div>
        </div>
        <div className="modal-footer">
          <button className="outline-button" onClick={onClose}>Close</button>
          <button className="primary-button" style={{ background: "#b84d4a" }} onClick={() => { onClose(); onSignOut(); }}>
            <LogOut size={15} /> Sign out
          </button>
        </div>
      </div>
    </div>
  );
}

/* =========================================================================
   SIDE NAVIGATION & TOP BAR
   ========================================================================= */
function SideNav({
  activeView,
  setActiveView,
  mobileOpen,
  setMobileOpen,
  onOpenProfile,
  onOpenAdmin,
  onSignOut,
}: {
  activeView: View;
  setActiveView: (view: View) => void;
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
  onOpenProfile: () => void;
  onOpenAdmin: () => void;
  onSignOut: () => void;
}) {
  return (
    <aside className={`side-nav ${mobileOpen ? "side-nav--open" : ""}`}>
      <div className="side-nav__top">
        <Logo inverted />
        <button className="sidebar-close" onClick={() => setMobileOpen(false)} aria-label="Close navigation"><X size={18} /></button>
      </div>
      <div className="side-nav__system">
        <span className="pulse-dot" />
        <span>Fleet network online (FD001-FD004)</span>
      </div>
      <nav className="side-nav__body" aria-label="AERIS navigation">
        {navGroups.map((group) => (
          <div className="nav-group" key={group.label}>
            <p>{group.label}</p>
            {group.items.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  className={`nav-item ${activeView === item.view ? "nav-item--active" : ""}`}
                  key={item.label}
                  onClick={() => { setActiveView(item.view); setMobileOpen(false); }}
                >
                  <Icon size={15} /> <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        ))}
      </nav>
      <div className="side-nav__bottom">
        <button className="nav-item" onClick={onOpenProfile}><UserCircle2 size={15} /> <span>User profile</span></button>
        <button className="nav-item" onClick={onOpenAdmin}><Settings2 size={15} /> <span>Admin panel</span></button>
        <button className="nav-item nav-item--signout" onClick={onSignOut}><LogOut size={15} /> <span>Sign out</span></button>
      </div>
    </aside>
  );
}

function TopBar({
  onMenu,
  activeView,
  user,
  unreadAlertCount,
  onOpenSystemHealth,
  onOpenProfile,
  onSignOut,
  onViewAlerts,
}: {
  onMenu: () => void;
  activeView: View;
  user: any;
  unreadAlertCount: number;
  onOpenSystemHealth: () => void;
  onOpenProfile: () => void;
  onSignOut: () => void;
  onViewAlerts: () => void;
}) {
  const [notifOpen, setNotifOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const titles: Record<View, string> = {
    overview: "Fleet overview",
    registry: "Aircraft registry",
    telemetry: "Live telemetry & 3D instrumentation",
    twin: "3D Digital Twin (Full Page Stand)",
    alerts: "Alert center",
    maintenance: "Maintenance control",
    analytics: "Model analytics & exports",
    simulator: "What-if degradation simulator",
  };

  return (
    <header className="top-bar">
      <button className="menu-button" onClick={onMenu} aria-label="Open navigation"><Menu size={19} /></button>
      <div className="top-bar__title">
        <p className="eyebrow">Fleet intelligence / F001-FD004</p>
        <h1>{titles[activeView]}</h1>
      </div>
      <div className="top-bar__tools">
        {/* System Health Chip */}
        <button className="system-chip" onClick={onOpenSystemHealth} title="Click to view live system diagnostic health">
          <span className="pulse-dot" /> All systems nominal
        </button>

        {/* Notification Bell */}
        <div className="popover-anchor">
          <button
            className="icon-button"
            aria-label="Notifications"
            onClick={() => setNotifOpen(!notifOpen)}
            title="Fleet alerts and maintenance notifications"
          >
            <BellRing size={17} />
            {unreadAlertCount > 0 && <i>{unreadAlertCount}</i>}
          </button>
          {notifOpen && (
            <div className="dropdown-menu dropdown-menu--wide">
              <div className="dropdown-header">
                <h4>Fleet Notifications ({unreadAlertCount})</h4>
                <button
                  className="quiet-action"
                  onClick={() => {
                    setNotifOpen(false);
                    onViewAlerts();
                  }}
                >
                  View all in Alert Center
                </button>
              </div>
              <div className="dropdown-notification" onClick={() => { setNotifOpen(false); onViewAlerts(); }}>
                <span className="notification-dot" style={{ background: "#b84d4a" }} />
                <div>
                  <strong style={{ fontSize: "11px", color: "#12304c", display: "block" }}>Critical EGT Variance on E-003</strong>
                  <span style={{ fontSize: "10px", color: "#677b8c" }}>+18°C above normal cruise threshold. Borescope due.</span>
                </div>
              </div>
              <div className="dropdown-notification" onClick={() => { setNotifOpen(false); onViewAlerts(); }}>
                <span className="notification-dot" style={{ background: "#d58a24" }} />
                <div>
                  <strong style={{ fontSize: "11px", color: "#12304c", display: "block" }}>RUL Warning on Engine E-017</strong>
                  <span style={{ fontSize: "10px", color: "#677b8c" }}>Remaining Useful Life predicted below 5,000 cycles.</span>
                </div>
              </div>
              <div className="dropdown-notification" onClick={() => { setNotifOpen(false); onViewAlerts(); }}>
                <span className="notification-dot" style={{ background: "#4f7aa8" }} />
                <div>
                  <strong style={{ fontSize: "11px", color: "#12304c", display: "block" }}>Work Order WO-1003 Assigned</strong>
                  <span style={{ fontSize: "10px", color: "#677b8c" }}>Dispatched to M. Fernandes for scheduled A-check.</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* User Avatar Chip */}
        <div className="popover-anchor">
          <button
            className="user-chip"
            onClick={() => setUserMenuOpen(!userMenuOpen)}
            title="User profile & workstation controls"
          >
            <span>{user?.full_name?.split(" ").map((n: string) => n[0]).join("") || "OM"}</span>
            <ChevronDown size={15} />
          </button>
          {userMenuOpen && (
            <div className="dropdown-menu">
              <div className="dropdown-header">
                <div>
                  <strong style={{ fontSize: "11px", color: "#0e2d49", display: "block" }}>{user?.full_name || "Lead Engineer"}</strong>
                  <span style={{ fontSize: "9px", color: "#748594" }}>{user?.email || "engineer@aeris.aero"}</span>
                </div>
              </div>
              <button className="dropdown-item" onClick={() => { setUserMenuOpen(false); onOpenProfile(); }}>
                <User size={14} /> My Profile &amp; Station
              </button>
              <button className="dropdown-item" onClick={() => { setUserMenuOpen(false); onOpenSystemHealth(); }}>
                <Activity size={14} /> System Diagnostics
              </button>
              <div className="dropdown-divider" />
              <button className="dropdown-item dropdown-item--danger" onClick={() => { setUserMenuOpen(false); onSignOut(); }}>
                <LogOut size={14} /> Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

function DashboardFrame({
  children,
  activeView,
  setActiveView,
  onSignOut,
  user,
  unreadAlertCount,
}: {
  children: React.ReactNode;
  activeView: View;
  setActiveView: (view: View) => void;
  onSignOut: () => void;
  user: any;
  unreadAlertCount: number;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [systemHealthOpen, setSystemHealthOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);

  return (
    <div className="app-shell">
      <SideNav
        activeView={activeView}
        setActiveView={setActiveView}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
        onOpenProfile={() => setProfileOpen(true)}
        onOpenAdmin={() => setAdminOpen(true)}
        onSignOut={onSignOut}
      />
      {mobileOpen && <button className="nav-backdrop" aria-label="Close navigation" onClick={() => setMobileOpen(false)} />}
      <div className="app-main">
        <TopBar
          activeView={activeView}
          onMenu={() => setMobileOpen(true)}
          user={user}
          unreadAlertCount={unreadAlertCount}
          onOpenSystemHealth={() => setSystemHealthOpen(true)}
          onOpenProfile={() => setProfileOpen(true)}
          onSignOut={onSignOut}
          onViewAlerts={() => setActiveView("alerts")}
        />
        <main className="content-stage">{children}</main>
        <button className="signout-float" onClick={onSignOut}><LogOut size={15} /> Sign out</button>
      </div>

      <SystemHealthModal isOpen={systemHealthOpen} onClose={() => setSystemHealthOpen(false)} />
      <UserProfileModal isOpen={profileOpen} onClose={() => setProfileOpen(false)} user={user} onSignOut={onSignOut} />
      <SystemHealthModal isOpen={adminOpen} onClose={() => setAdminOpen(false)} />
    </div>
  );
}

/* =========================================================================
   ACTIVE ENGINE REGISTRY & TABLE
   ========================================================================= */
function EngineTable({
  limit,
  enginesList,
  onSelectEngine,
}: {
  limit?: number;
  enginesList: EngineRecord[];
  onSelectEngine: (eng: EngineRecord) => void;
}) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [filterOpen, setFilterOpen] = useState(false);
  const [page, setPage] = useState(1);
  const pageSize = limit || 5;

  const filtered = useMemo(() => {
    return enginesList.filter((e) => {
      const matchSearch =
        e.id.toLowerCase().includes(search.toLowerCase()) ||
        e.tail.toLowerCase().includes(search.toLowerCase()) ||
        e.model.toLowerCase().includes(search.toLowerCase()) ||
        e.serial.toLowerCase().includes(search.toLowerCase());
      const matchStatus = statusFilter === "ALL" || e.status.toUpperCase() === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [enginesList, search, statusFilter]);

  const totalPages = Math.ceil(filtered.length / pageSize) || 1;
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  return (
    <article className="panel registry-table">
      <div className="registry-toolbar">
        <div className="table-title">
          <span className="eyebrow">Engine inventory &amp; diagnostic status</span>
          <h2>Active engine registry</h2>
        </div>
        <div className="table-actions">
          <label className="search-box">
            <Search size={15} />
            <input
              placeholder="Search engine ID, tail number, serial..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            />
          </label>
          <div className="popover-anchor">
            <button className="outline-button" onClick={() => setFilterOpen(!filterOpen)}>
              <Filter size={15} /> {statusFilter === "ALL" ? "All Filters" : statusFilter}
            </button>
            {filterOpen && (
              <div className="dropdown-menu">
                <button className="dropdown-item" onClick={() => { setStatusFilter("ALL"); setFilterOpen(false); setPage(1); }}>
                  All Statuses ({enginesList.length})
                </button>
                <button className="dropdown-item" onClick={() => { setStatusFilter("HEALTHY"); setFilterOpen(false); setPage(1); }}>
                  <span className="status-badge status-badge--healthy">Healthy</span>
                </button>
                <button className="dropdown-item" onClick={() => { setStatusFilter("MONITOR"); setFilterOpen(false); setPage(1); }}>
                  <span className="status-badge status-badge--monitor">Monitor</span>
                </button>
                <button className="dropdown-item" onClick={() => { setStatusFilter("MAINTENANCE"); setFilterOpen(false); setPage(1); }}>
                  <span className="status-badge status-badge--maintenance">Maintenance</span>
                </button>
                <button className="dropdown-item" onClick={() => { setStatusFilter("CRITICAL"); setFilterOpen(false); setPage(1); }}>
                  <span className="status-badge status-badge--critical">Critical</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Engine ID</th>
              <th>Tail number</th>
              <th>Position</th>
              <th>Model</th>
              <th>Serial number</th>
              <th>Status</th>
              <th>RUL (cycles)</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {paginated.length > 0 ? (
              paginated.map((engine) => (
                <tr key={engine.id}>
                  <td><strong>{engine.id}</strong></td>
                  <td>{engine.tail}</td>
                  <td>{engine.position}</td>
                  <td>{engine.model}</td>
                  <td className="mono">{engine.serial}</td>
                  <td><StatusBadge status={engine.status} /></td>
                  <td><strong>{engine.rul}</strong></td>
                  <td>
                    <button
                      className="table-icon"
                      aria-label={`View ${engine.id}`}
                      onClick={() => onSelectEngine(engine)}
                      title={`Open complete diagnostic dossier for ${engine.id}`}
                    >
                      <Eye size={15} />
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={8} style={{ textAlign: "center", padding: "24px", color: "#748696" }}>
                  No engines match the search or filter query.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="table-footer">
        <span>
          Showing {filtered.length === 0 ? 0 : (page - 1) * pageSize + 1} to {Math.min(page * pageSize, filtered.length)} of {filtered.length} engines
        </span>
        <div>
          <button className="pager" disabled={page === 1} onClick={() => setPage(p => Math.max(1, p - 1))}>
            Prev
          </button>
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
            <button
              key={p}
              className={`pager ${p === page ? "pager--active" : ""}`}
              onClick={() => setPage(p)}
            >
              {p}
            </button>
          ))}
          <button className="pager" disabled={page === totalPages} onClick={() => setPage(p => Math.min(totalPages, p + 1))}>
            <ChevronRight size={14} />
          </button>
        </div>
      </div>
    </article>
  );
}

/* =========================================================================
   OVERVIEW VIEW
   ========================================================================= */
function Overview({
  onViewChange,
  enginesList,
  onSelectEngine,
  alertsList,
}: {
  onViewChange: (view: View) => void;
  enginesList: EngineRecord[];
  onSelectEngine: (eng: EngineRecord) => void;
  alertsList: AlertRecord[];
}) {
  const healthyCount = enginesList.filter(e => e.status === "Healthy").length;
  const monitorCount = enginesList.filter(e => e.status === "Monitor").length;
  const maintCount = enginesList.filter(e => e.status === "Maintenance").length;
  const criticalCount = enginesList.filter(e => e.status === "Critical").length;

  const liveHealthData = [
    { name: "Healthy", value: healthyCount * 22, color: "#177a63" },
    { name: "Monitor", value: monitorCount * 12, color: "#4f7aa8" },
    { name: "Maintenance", value: maintCount * 8, color: "#d58a24" },
    { name: "Critical", value: criticalCount * 6, color: "#b84d4a" },
  ];

  return (
    <>
      <section className="metric-strip">
        <MiniKpi label="Total aircraft" value="128" note="Across 12 operators" />
        <MiniKpi label="Total engines" value="256" note="99.4% data coverage" />
        <MiniKpi label="Healthy engines" value="182" note="71% of fleet" tone="good" />
        <MiniKpi label="Engines at risk" value="54" note="Requires review" tone="warning" />
        <MiniKpi label="Critical engines" value="16" note="Immediate action" tone="danger" />
      </section>

      <section className="overview-grid overview-grid--main">
        <article className="panel health-panel">
          <CardHeader
            eyebrow="Fleet condition"
            title="Fleet health distribution"
            action={<button className="quiet-action" onClick={() => onViewChange("registry")}>View details <ChevronRight size={14} /></button>}
          />
          <div className="donut-layout">
            <div className="donut-wrap">
              <ResponsiveContainer width="100%" height={170}>
                <PieChart>
                  <Pie data={liveHealthData} dataKey="value" innerRadius={53} outerRadius={76} paddingAngle={2} stroke="none" startAngle={90} endAngle={-270}>
                    {liveHealthData.map((entry) => <Cell key={entry.name} fill={entry.color} />)}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="donut-total"><strong>256</strong><span>engines</span></div>
            </div>
            <div className="health-legend">
              {liveHealthData.map((item) => (
                <div key={item.name}>
                  <span style={{ backgroundColor: item.color }} />
                  <p>{item.name}</p>
                  <strong>{item.value}</strong>
                </div>
              ))}
            </div>
          </div>
        </article>

        <article className="panel trend-panel">
          <CardHeader
            eyebrow="Reliability &amp; Prognostics"
            title="RUL Outlier Trajectories"
            action={<button className="quiet-action" onClick={() => onViewChange("analytics")}><BarChart3 size={16} /></button>}
          />
          <div className="chart-legend">
            <span><i className="legend-line legend-line--blue" /> Fleet risk signal</span>
            <span>Cycles remaining (NASA C-MAPSS)</span>
          </div>
          <ResponsiveContainer width="100%" height={180}>
            <AreaChart data={rulData} margin={{ top: 10, right: 8, left: -27, bottom: 0 }}>
              <defs>
                <linearGradient id="riskfill" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor="#2b6fae" stopOpacity={0.28} />
                  <stop offset="100%" stopColor="#2b6fae" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#e7edf2" vertical={false} />
              <XAxis dataKey="cycle" tickLine={false} axisLine={false} tick={{ fill: "#788694", fontSize: 10 }} />
              <YAxis tickLine={false} axisLine={false} tick={{ fill: "#788694", fontSize: 10 }} />
              <Tooltip contentStyle={{ borderRadius: 4, border: "1px solid #dfe6ed", boxShadow: "0 10px 25px rgba(11,31,52,.12)" }} />
              <Area type="monotone" dataKey="actual" stroke="#1f69aa" strokeWidth={2} fill="url(#riskfill)" />
              <Line type="monotone" dataKey="predicted" stroke="#8ea6bc" strokeWidth={1.5} strokeDasharray="4 4" dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </article>
      </section>

      <section className="overview-grid overview-grid--detail">
        <article className="panel alert-panel">
          <CardHeader
            eyebrow="Action queue"
            title="Recent priority alerts"
            action={<button className="quiet-action" onClick={() => onViewChange("alerts")}>View all in center <ChevronRight size={14} /></button>}
          />
          <div className="table-wrap table-wrap--alerts">
            <table>
              <thead>
                <tr><th>Time</th><th>Engine</th><th>Alert signal</th><th>Severity</th><th>Status</th></tr>
              </thead>
              <tbody>
                {alertsList.slice(0, 4).map((alert) => (
                  <tr key={`${alert.time}-${alert.engine}`}>
                    <td>{alert.time}</td>
                    <td><strong>{alert.engine}</strong></td>
                    <td>{alert.alert}</td>
                    <td><StatusBadge status={alert.severity} /></td>
                    <td><span className="muted-text">{alert.state}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>

        <article className="panel action-panel">
          <CardHeader eyebrow="Recommended AI intervention" title="Maintenance focus" />
          <div className="maintenance-focus">
            <div className="focus-score">
              <span>Priority score</span>
              <strong>86</strong>
              <small>/100 Critical</small>
            </div>
            <div className="focus-copy">
              <StatusBadge status="Critical" />
              <h3>Inspect Combustor Liner (E-003)</h3>
              <p>E-003 exhibits persistent +18°C EGT deviation beyond allowable thermal thresholds across 3 consecutive flights.</p>
              <div style={{ display: "flex", gap: "8px", marginTop: "12px" }}>
                <button className="primary-button primary-button--small" onClick={() => onViewChange("maintenance")}>
                  Open work order <ChevronRight size={14} />
                </button>
                <button className="outline-button" onClick={() => onViewChange("twin")}>
                  <Compass size={14} /> Open 3D Twin
                </button>
              </div>
            </div>
          </div>
        </article>
      </section>

      <section className="section-caption">
        <span>Active Fleet Inventory</span>
        <button onClick={() => onViewChange("registry")}>Open full registry <ChevronRight size={14} /></button>
      </section>
      <EngineTable limit={5} enginesList={enginesList} onSelectEngine={onSelectEngine} />
    </>
  );
}

/* =========================================================================
   REGISTRY VIEW
   ========================================================================= */
function Registry({
  enginesList,
  onOpenAddAircraft,
  onSelectEngine,
}: {
  enginesList: EngineRecord[];
  onOpenAddAircraft: () => void;
  onSelectEngine: (eng: EngineRecord) => void;
}) {
  return (
    <>
      <section className="registry-heading">
        <div>
          <p className="eyebrow">Fleet intelligence / inventory</p>
          <h2>Aircraft &amp; engine registry</h2>
          <p>Live aircraft records connected to current engine health and telemetry signals.</p>
        </div>
        <button className="primary-button" onClick={onOpenAddAircraft}>
          <Plane size={15} /> Add aircraft / engine
        </button>
      </section>
      <section className="metric-strip metric-strip--registry">
        <MiniKpi label="In active service" value="112" note="87.5% of fleet" tone="good" />
        <MiniKpi label="Scheduled maintenance" value="11" note="Next 30 days" tone="warning" />
        <MiniKpi label="Grounded / MRO" value="5" note="Review required" tone="danger" />
      </section>
      <EngineTable enginesList={enginesList} onSelectEngine={onSelectEngine} />
    </>
  );
}

/* =========================================================================
   3D TURBINE TELEMETRY VIEW (Interactive Three.js 3D Model with Expand)
   ========================================================================= */
function Telemetry({
  selectedEngineId,
  onBack,
  onCreateWO,
  onLaunchFull3D,
}: {
  selectedEngineId?: string;
  onBack: () => void;
  onCreateWO: (id: string) => void;
  onLaunchFull3D: () => void;
}) {
  const engineId = selectedEngineId || "E-003";

  return (
    <>
      <section className="telemetry-heading">
        <button className="back-link" onClick={onBack}>
          <ChevronRight size={15} style={{ transform: "rotate(180deg)" }} /> Back to fleet overview
        </button>
        <div className="telemetry-heading__row">
          <div>
            <p className="eyebrow">Engine {engineId} · VT-BXD · Left Wing Position</p>
            <h2>Live 3D telemetry &amp; sensor instrumentation</h2>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <button className="outline-button" onClick={onLaunchFull3D}>
              <Maximize2 size={14} /> Full Page 3D Digital Twin
            </button>
            <span className="live-indicator"><i /> Live streaming</span>
          </div>
        </div>
      </section>

      <section className="metric-strip metric-strip--telemetry">
        <MiniKpi label="N1 Fan (%)" value="78.4" note="Nominal range" />
        <MiniKpi label="EGT (°C)" value="692" note="+18°C vs baseline" tone="warning" />
        <MiniKpi label="Fuel flow (kg/s)" value="12.4" note="Within tolerance" />
        <MiniKpi label="Oil pressure (PSI)" value="58.7" note="Normal" />
        <MiniKpi label="Vibration (mm/s)" value="3.2" note="Monitor trend" tone="warning" />
        <MiniKpi label="Predicted RUL" value="4,240" note="Cycles remaining" tone="danger" />
      </section>

      {/* Embedded Interactive 3D Digital Twin Viewer */}
      <section style={{ marginBottom: "20px" }}>
        <article className="panel" style={{ padding: "0", overflow: "hidden" }}>
          <div style={{ padding: "14px 20px", borderBottom: "1px solid #dfe6ec", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <span className="eyebrow">WebGL 3D Engine Simulation Stand</span>
              <h3 style={{ margin: 0, fontFamily: "Barlow Condensed, sans-serif", fontSize: "19px", color: "#143755" }}>
                Turbofan 3D Interactive Model (INCOM-T65 / LEAP-1A)
              </h3>
            </div>
            <button className="primary-button primary-button--small" onClick={onLaunchFull3D}>
              <Maximize2 size={13} /> Full Screen 3D Stand
            </button>
          </div>
          <Turbine3DViewer engineId={engineId} />
        </article>
      </section>

      <section className="telemetry-grid">
        <article className="panel telemetry-chart">
          <CardHeader
            eyebrow="Real-time multi-sensor telemetry"
            title="Sensor time-series trends"
            action={<button className="quiet-action"><ChevronsUpDown size={15} /> All 21 channels</button>}
          />
          <div className="chart-legend">
            <span><i className="legend-line legend-line--blue" /> N1 Fan Speed (%)</span>
            <span><i className="legend-line legend-line--red" /> Exhaust Temp EGT (°C)</span>
            <span><i className="legend-line legend-line--slate" /> Vibration Amplitude</span>
          </div>
          <ResponsiveContainer width="100%" height={255}>
            <LineChart data={telemetry} margin={{ top: 14, right: 8, left: -25, bottom: 0 }}>
              <CartesianGrid stroke="#e7edf2" vertical={false} />
              <XAxis dataKey="time" tickLine={false} axisLine={false} tick={{ fill: "#788694", fontSize: 10 }} />
              <YAxis tickLine={false} axisLine={false} tick={{ fill: "#788694", fontSize: 10 }} />
              <Tooltip />
              <Line type="monotone" dataKey="n1" stroke="#2670ad" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="egt" stroke="#b94e4a" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="vib" stroke="#7d8c99" strokeWidth={1.8} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </article>

        <article className="panel">
          <CardHeader eyebrow="Prescriptive recommendation" title="Recommended action" />
          <div className="recommendation">
            <AlertTriangle size={24} />
            <div>
              <h3>Inspect Combustor Liner &amp; Nozzles</h3>
              <p>Schedule borescope inspection within 10 flight cycles. Sustained EGT signal across completed flight sectors indicates combustor thermal barrier degradation.</p>
              <button className="primary-button primary-button--small" onClick={() => onCreateWO(engineId)}>
                <Wrench size={14} /> Create MRO work order <ChevronRight size={14} />
              </button>
            </div>
          </div>
        </article>
      </section>
    </>
  );
}

/* =========================================================================
   FULL-PAGE 3D DIGITAL TWIN VIEW
   ========================================================================= */
function FullPageTwinView({ engineId, onBack }: { engineId: string; onBack: () => void }) {
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
        <div>
          <button className="back-link" onClick={onBack} style={{ marginBottom: "6px" }}>
            <ChevronRight size={15} style={{ transform: "rotate(180deg)" }} /> Return to Fleet Operations
          </button>
          <h2 style={{ margin: 0, fontFamily: "Barlow Condensed, sans-serif", fontSize: "28px", color: "#112f4d" }}>
            Full-Page 3D Digital Twin Flight Workbench · Engine {engineId}
          </h2>
        </div>
      </div>
      <Turbine3DViewer fullPage engineId={engineId} onCloseFullPage={onBack} />
    </div>
  );
}

/* =========================================================================
   ALERT CENTER
   ========================================================================= */
function Alerts({
  alertsList,
  onMarkAllAsRead,
  onSelectAlert,
}: {
  alertsList: AlertRecord[];
  onMarkAllAsRead: () => void;
  onSelectAlert: (alert: AlertRecord) => void;
}) {
  const [filterSeverity, setFilterSeverity] = useState<string>("ALL");

  const filteredAlerts = useMemo(() => {
    if (filterSeverity === "ALL") return alertsList;
    return alertsList.filter(a => a.severity.toUpperCase() === filterSeverity);
  }, [alertsList, filterSeverity]);

  return (
    <>
      <section className="registry-heading">
        <div>
          <p className="eyebrow">Action queue / live signals</p>
          <h2>Alert center</h2>
          <p>Resolve flight exceptions in priority order while preserving a complete airworthiness maintenance trail.</p>
        </div>
        <button className="outline-button" onClick={onMarkAllAsRead}>
          <ShieldCheck size={15} /> Mark all as acknowledged
        </button>
      </section>

      <div className="tab-strip">
        <button className={`tab ${filterSeverity === "ALL" ? "tab--active" : ""}`} onClick={() => setFilterSeverity("ALL")}>
          All <span>{alertsList.length}</span>
        </button>
        <button className={`tab ${filterSeverity === "CRITICAL" ? "tab--active" : ""}`} onClick={() => setFilterSeverity("CRITICAL")}>
          Critical <span>{alertsList.filter(a => a.severity === "Critical").length}</span>
        </button>
        <button className={`tab ${filterSeverity === "MAINTENANCE" ? "tab--active" : ""}`} onClick={() => setFilterSeverity("MAINTENANCE")}>
          Maintenance <span>{alertsList.filter(a => a.severity === "Maintenance").length}</span>
        </button>
        <button className={`tab ${filterSeverity === "MONITOR" ? "tab--active" : ""}`} onClick={() => setFilterSeverity("MONITOR")}>
          Monitor <span>{alertsList.filter(a => a.severity === "Monitor").length}</span>
        </button>
        <button className={`tab ${filterSeverity === "INFO" ? "tab--active" : ""}`} onClick={() => setFilterSeverity("INFO")}>
          Info <span>{alertsList.filter(a => a.severity === "Info").length}</span>
        </button>
      </div>

      <article className="panel alert-center">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Time</th>
                <th>Engine ID</th>
                <th>Tail no.</th>
                <th>Alert description</th>
                <th>Severity</th>
                <th>State</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredAlerts.length > 0 ? (
                filteredAlerts.map((alert, index) => (
                  <tr key={`${alert.time}-${alert.engine}-${index}`}>
                    <td>{alert.time}</td>
                    <td><strong>{alert.engine}</strong></td>
                    <td>{alert.registration}</td>
                    <td>{alert.alert}</td>
                    <td><StatusBadge status={alert.severity} /></td>
                    <td><span className="muted-text">{alert.state}</span></td>
                    <td>
                      <button className="table-icon" onClick={() => onSelectAlert(alert)} title="View alert diagnostics">
                        <ChevronRight size={15} />
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} style={{ textAlign: "center", padding: "20px", color: "#778899" }}>
                    No active alerts in this severity category.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </article>
    </>
  );
}

/* =========================================================================
   MAINTENANCE CONTROL
   ========================================================================= */
function Maintenance({
  workOrdersList,
  onOpenNewWO,
  onToggleWOStatus,
}: {
  workOrdersList: WorkOrderRecord[];
  onOpenNewWO: () => void;
  onToggleWOStatus: (id: string) => void;
}) {
  const [tab, setTab] = useState<"orders" | "schedule" | "inventory" | "technicians">("orders");

  return (
    <>
      <section className="registry-heading">
        <div>
          <p className="eyebrow">Maintenance planning / Fleet MRO</p>
          <h2>Maintenance control</h2>
          <p>Coordinate action plans and technician work orders across the fleet from a single operational queue.</p>
        </div>
        <button className="primary-button" onClick={onOpenNewWO}>
          <Wrench size={15} /> New work order
        </button>
      </section>

      <div className="tab-strip">
        <button className={`tab ${tab === "orders" ? "tab--active" : ""}`} onClick={() => setTab("orders")}>Work orders ({workOrdersList.length})</button>
        <button className={`tab ${tab === "schedule" ? "tab--active" : ""}`} onClick={() => setTab("schedule")}>Schedule &amp; Checks</button>
        <button className={`tab ${tab === "inventory" ? "tab--active" : ""}`} onClick={() => setTab("inventory")}>Spare Parts Inventory</button>
        <button className={`tab ${tab === "technicians" ? "tab--active" : ""}`} onClick={() => setTab("technicians")}>Technician Rosters</button>
      </div>

      {tab === "orders" && (
        <article className="panel maintenance-table">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>WO ID</th>
                  <th>Engine ID</th>
                  <th>Task description</th>
                  <th>Priority</th>
                  <th>Assigned Specialist</th>
                  <th>Status</th>
                  <th>Due date</th>
                  <th>Toggle Status</th>
                </tr>
              </thead>
              <tbody>
                {workOrdersList.map((order) => (
                  <tr key={order.id}>
                    <td><strong>{order.id}</strong></td>
                    <td>{order.engine}</td>
                    <td>{order.task}</td>
                    <td><span className={`priority priority--${order.priority.toLowerCase()}`}>{order.priority}</span></td>
                    <td>{order.assignedTo || "M. Fernandes"}</td>
                    <td>
                      <span className={`status-badge status-badge--${order.status === "Completed" ? "healthy" : order.status === "In progress" ? "monitor" : "maintenance"}`}>
                        {order.status}
                      </span>
                    </td>
                    <td>{order.due}</td>
                    <td>
                      <button
                        className="outline-button"
                        style={{ padding: "3px 8px", minHeight: "24px", fontSize: "9px" }}
                        onClick={() => onToggleWOStatus(order.id)}
                        title="Cycle Status: Open -> In progress -> Completed"
                      >
                        Advance Status
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="table-footer">
            <span>Showing {workOrdersList.length} active work orders</span>
            <span style={{ fontSize: "10px", color: "#617a91" }}>Click 'Advance Status' on any order to progress lifecycle</span>
          </div>
        </article>
      )}

      {tab === "schedule" && (
        <article className="panel">
          <CardHeader eyebrow="Fleet MRO Timeline" title="Upcoming Maintenance Intervals" />
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "14px" }}>
            <div style={{ padding: "14px", border: "1px solid #dce6ef", borderRadius: "5px", background: "#fdfdfd" }}>
              <span className="eyebrow" style={{ color: "#b84d4a" }}>A-Check Immediate</span>
              <h4 style={{ margin: "6px 0 2px" }}>Aircraft VT-BXD (Engine E-003)</h4>
              <p style={{ fontSize: "11px", color: "#647787" }}>Scheduled 22 May · Station BOM Hangar 3</p>
              <span className="status-badge status-badge--critical">Combustor Borescope</span>
            </div>
            <div style={{ padding: "14px", border: "1px solid #dce6ef", borderRadius: "5px", background: "#fdfdfd" }}>
              <span className="eyebrow" style={{ color: "#d58a24" }}>B-Check Planned</span>
              <h4 style={{ margin: "6px 0 2px" }}>Aircraft VT-KMP (Engine E-017)</h4>
              <p style={{ fontSize: "11px", color: "#647787" }}>Scheduled 28 May · Station DEL Hangar 1</p>
              <span className="status-badge status-badge--maintenance">Turbine Blade Inspection</span>
            </div>
            <div style={{ padding: "14px", border: "1px solid #dce6ef", borderRadius: "5px", background: "#fdfdfd" }}>
              <span className="eyebrow" style={{ color: "#19745f" }}>C-Check Routine</span>
              <h4 style={{ margin: "6px 0 2px" }}>Aircraft VT-AXN (Engines E-001/002)</h4>
              <p style={{ fontSize: "11px", color: "#647787" }}>Scheduled 15 June · Station BLR Hangar 2</p>
              <span className="status-badge status-badge--healthy">Heavy Airframe &amp; Core Overhaul</span>
            </div>
          </div>
        </article>
      )}

      {tab === "inventory" && (
        <article className="panel">
          <CardHeader eyebrow="Rotable &amp; Consumable Stock" title="Spare Parts Inventory" />
          <div className="parts-list">
            <p><span className="parts-dot parts-dot--amber" /> LEAP-1A Combustor Liner Kit <strong>4 sets available (Reorder threshold: 3)</strong></p>
            <p><span className="parts-dot parts-dot--red" /> Fuel Nozzle Replacement Pack (LEAP-1B) <strong>1 set available (Restock Dispatched)</strong></p>
            <p><span className="parts-dot parts-dot--green" /> Titanium Fan Blade Assembly (CFM56) <strong>18 available</strong></p>
            <p><span className="parts-dot parts-dot--green" /> High-Pressure Turbine Stage 1 Shrouds <strong>12 available</strong></p>
          </div>
        </article>
      )}

      {tab === "technicians" && (
        <article className="panel">
          <CardHeader eyebrow="Certified Engineering Teams" title="Active Airworthiness Personnel" />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", fontSize: "11px" }}>
            <div style={{ padding: "12px", background: "#f5f9fc", borderRadius: "4px" }}>
              <strong>M. Fernandes</strong> · Lead Propulsion Inspector (Cert #AERO-4921)
              <p style={{ margin: "4px 0 0", color: "#607689" }}>Assigned to E-003 Borescope Inspection</p>
            </div>
            <div style={{ padding: "12px", background: "#f5f9fc", borderRadius: "4px" }}>
              <strong>A. Sharma</strong> · Senior Diagnostics &amp; Avionics Lead (Cert #AERO-3810)
              <p style={{ margin: "4px 0 0", color: "#607689" }}>Assigned to E-017 RUL Recalibration</p>
            </div>
          </div>
        </article>
      )}

      <section className="maintenance-summary">
        <article className="panel">
          <CardHeader eyebrow="Capacity" title="Technician allocation" />
          <div className="allocation">
            <div>
              <strong>78%</strong>
              <span>Scheduled hours</span>
            </div>
            <div className="allocation-bars">
              <i style={{ width: "85%" }} />
              <i style={{ width: "62%" }} />
              <i style={{ width: "43%" }} />
            </div>
          </div>
        </article>
        <article className="panel">
          <CardHeader eyebrow="Inventory signal" title="Parts requiring attention" />
          <div className="parts-list">
            <p><span className="parts-dot parts-dot--amber" /> Combustor liner <strong>4 available</strong></p>
            <p><span className="parts-dot parts-dot--red" /> Fuel nozzle kit <strong>1 available</strong></p>
            <p><span className="parts-dot parts-dot--green" /> Fan blade set <strong>18 available</strong></p>
          </div>
        </article>
      </section>
    </>
  );
}

/* =========================================================================
   WHAT-IF DEGRADATION SIMULATOR
   ========================================================================= */
function Simulator() {
  const [cyclesAdded, setCyclesAdded] = useState(50);
  const [egtDelta, setEgtDelta] = useState(15);
  const [fuelFlowVariance, setFuelFlowVariance] = useState(5);

  const simulatedRul = Math.max(800, Math.round(9120 - (cyclesAdded * 28 + egtDelta * 85 + fuelFlowVariance * 45)));
  const simulatedHealth: Severity = simulatedRul < 3000 ? "Critical" : simulatedRul < 6000 ? "Maintenance" : simulatedRul < 12000 ? "Monitor" : "Healthy";

  return (
    <>
      <section className="registry-heading">
        <div>
          <p className="eyebrow">Prognostic AI Modeling / Scenario Sandbox</p>
          <h2>What-if flight degradation simulator</h2>
          <p>Model flight cycle load stress, temperature variations, and fuel flow deviations to predict remaining useful life trajectory.</p>
        </div>
      </section>

      <section className="analytics-grid">
        <article className="panel">
          <CardHeader eyebrow="Operational stress parameters" title="Simulation Controls" />
          <div style={{ display: "flex", flexDirection: "column", gap: "18px", marginTop: "10px" }}>
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px", marginBottom: "6px" }}>
                <span>Additional Flight Cycles (+{cyclesAdded} cycles)</span>
                <strong>{cyclesAdded}</strong>
              </div>
              <input
                type="range"
                min="0"
                max="250"
                value={cyclesAdded}
                onChange={e => setCyclesAdded(Number(e.target.value))}
                style={{ width: "100%", accentColor: "#062d59" }}
              />
            </div>

            <div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px", marginBottom: "6px" }}>
                <span>EGT Temperature Variance (+{egtDelta}°C)</span>
                <strong>+{egtDelta}°C</strong>
              </div>
              <input
                type="range"
                min="-10"
                max="40"
                value={egtDelta}
                onChange={e => setEgtDelta(Number(e.target.value))}
                style={{ width: "100%", accentColor: "#b84d4a" }}
              />
            </div>

            <div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px", marginBottom: "6px" }}>
                <span>Fuel Flow Deviation (+{fuelFlowVariance}%)</span>
                <strong>+{fuelFlowVariance}%</strong>
              </div>
              <input
                type="range"
                min="-5"
                max="20"
                value={fuelFlowVariance}
                onChange={e => setFuelFlowVariance(Number(e.target.value))}
                style={{ width: "100%", accentColor: "#d58a24" }}
              />
            </div>
          </div>
        </article>

        <article className="panel" style={{ background: "#f8fafc" }}>
          <CardHeader eyebrow="AI Prognostic Output" title="Simulated RUL Impact" />
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "20px" }}>
            <span className="eyebrow">Predicted Remaining Useful Life</span>
            <strong style={{ fontSize: "52px", color: simulatedHealth === "Critical" ? "#b84d4a" : simulatedHealth === "Maintenance" ? "#d58a24" : "#062d59", fontFamily: "Barlow Condensed, sans-serif" }}>
              {simulatedRul.toLocaleString()}
            </strong>
            <span style={{ fontSize: "11px", color: "#617789", marginBottom: "14px" }}>Flight cycles remaining until required shop visit</span>
            <StatusBadge status={simulatedHealth} />
          </div>
        </article>
      </section>
    </>
  );
}

/* =========================================================================
   MODEL ANALYTICS & EXPORT REPORT
   ========================================================================= */
function Analytics({ enginesList, onShowToast }: { enginesList: EngineRecord[]; onShowToast: (msg: string) => void }) {
  const handleExportReport = () => {
    const headers = "Engine ID,Tail Number,Wing Position,Turbofan Model,Serial Number,Health Status,Predicted RUL (Cycles),Cycles Flown,EGT Temp (C),Vibration (mm/s)\n";
    const rows = enginesList.map(e =>
      `"${e.id}","${e.tail}","${e.position}","${e.model}","${e.serial}","${e.status}","${e.rul}","${e.cycles || 2500}","${e.egt || 640}","${e.vibration || 1.5}"`
    ).join("\n");

    const csvContent = "data:text/csv;charset=utf-8," + encodeURIComponent(headers + rows);
    const downloadAnchor = document.createElement("a");
    downloadAnchor.setAttribute("href", csvContent);
    downloadAnchor.setAttribute("download", `AERIS_Fleet_Reliability_Report_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    document.body.removeChild(downloadAnchor);

    onShowToast("AERIS Fleet Analytics CSV report exported successfully.");
  };

  return (
    <>
      <section className="registry-heading">
        <div>
          <p className="eyebrow">Predictive model / validation</p>
          <h2>Model analytics &amp; fleet intelligence reports</h2>
          <p>Evaluate predictive signal quality and export official airworthiness intelligence packages.</p>
        </div>
        <button className="primary-button" onClick={handleExportReport}>
          <Download size={15} /> Export Fleet CSV Report
        </button>
      </section>

      <section className="metric-strip metric-strip--analytics">
        <MiniKpi label="Overall accuracy" value="94.2%" note="NASA C-MAPSS validation" tone="good" />
        <MiniKpi label="MAE (cycles)" value="812" note="± 42 cycles confidence" />
        <MiniKpi label="RMSE (cycles)" value="1,320" note="Down 4.1% over baseline" />
        <MiniKpi label="R² score" value="0.91" note="High agreement" tone="good" />
      </section>

      <section className="analytics-grid">
        <article className="panel model-agreement">
          <CardHeader eyebrow="Reliability consensus" title="Model agreement" />
          <div className="agreement-content">
            <div className="agreement-ring">
              <strong>91%</strong>
              <span>aligned</span>
            </div>
            <div>
              <p><span className="legend-swatch legend-swatch--navy" /> High agreement <strong>184</strong></p>
              <p><span className="legend-swatch legend-swatch--blue" /> Medium agreement <strong>46</strong></p>
              <p><span className="legend-swatch legend-swatch--gray" /> Disagreement <strong>26</strong></p>
            </div>
          </div>
        </article>

        <article className="panel feature-importance">
          <CardHeader eyebrow="Global model factors" title="Sensor feature importance (SHAP)" />
          <div className="feature-row"><span>N1 - EGT delta</span><i style={{ width: "88%" }} /><strong>88</strong></div>
          <div className="feature-row"><span>S5 fuel flow</span><i style={{ width: "74%" }} /><strong>74</strong></div>
          <div className="feature-row"><span>S12 EGT deviation</span><i style={{ width: "62%" }} /><strong>62</strong></div>
          <div className="feature-row"><span>S2 fan inlet pressure</span><i style={{ width: "48%" }} /><strong>48</strong></div>
          <div className="feature-row"><span>S7 oil pressure</span><i style={{ width: "34%" }} /><strong>34</strong></div>
        </article>
      </section>
    </>
  );
}

/* =========================================================================
   MAIN DASHBOARD
   ========================================================================= */
function Dashboard({
  onSignOut,
  user,
  initialView = "overview",
}: {
  onSignOut: () => void;
  user: any;
  initialView?: View;
}) {
  const [activeView, setActiveView] = useState<View>(initialView);
  const [enginesList, setEnginesList] = useState<EngineRecord[]>(defaultEngines);
  const [alertsList, setAlertsList] = useState<AlertRecord[]>(defaultAlerts);
  const [workOrdersList, setWorkOrdersList] = useState<WorkOrderRecord[]>(defaultWorkOrders);

  const [selectedEngine, setSelectedEngine] = useState<EngineRecord | null>(defaultEngines[2]);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [addAircraftOpen, setAddAircraftOpen] = useState(false);
  const [newWOOpen, setNewWOOpen] = useState(false);
  const [woTargetEngine, setWoTargetEngine] = useState("E-003");
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleOpenEngineDetail = (engine: EngineRecord) => {
    setSelectedEngine(engine);
    setDetailModalOpen(true);
  };

  const handleInspectTelemetry = (engineId: string) => {
    const found = enginesList.find(e => e.id === engineId);
    if (found) setSelectedEngine(found);
    setDetailModalOpen(false);
    setActiveView("telemetry");
  };

  const handleOpenCreateWO = (engineId: string) => {
    setWoTargetEngine(engineId);
    setNewWOOpen(true);
  };

  const handleAddAircraft = (newEngine: EngineRecord) => {
    setEnginesList(prev => [newEngine, ...prev]);
    showToast(`Aircraft ${newEngine.tail} (Engine ${newEngine.id}) registered into fleet.`);
  };

  const handleAddWorkOrder = (newWO: WorkOrderRecord) => {
    setWorkOrdersList(prev => [newWO, ...prev]);
    showToast(`Work order ${newWO.id} dispatched successfully.`);
  };

  const handleToggleWOStatus = (woId: string) => {
    setWorkOrdersList(prev =>
      prev.map(wo => {
        if (wo.id === woId) {
          const nextStatus = wo.status === "Open" ? "In progress" : wo.status === "In progress" ? "Completed" : "Open";
          return { ...wo, status: nextStatus };
        }
        return wo;
      })
    );
    showToast(`Updated work order ${woId} status.`);
  };

  const handleMarkAllAlertsRead = () => {
    setAlertsList(prev => prev.map(a => ({ ...a, state: "Acknowledged" })));
    showToast("All active fleet alerts acknowledged.");
  };

  const unreadAlertCount = alertsList.filter(a => a.state === "New").length;

  const content = useMemo(() => {
    if (activeView === "registry") {
      return (
        <Registry
          enginesList={enginesList}
          onOpenAddAircraft={() => setAddAircraftOpen(true)}
          onSelectEngine={handleOpenEngineDetail}
        />
      );
    }
    if (activeView === "telemetry") {
      return (
        <Telemetry
          selectedEngineId={selectedEngine?.id}
          onBack={() => setActiveView("overview")}
          onCreateWO={handleOpenCreateWO}
          onLaunchFull3D={() => setActiveView("twin")}
        />
      );
    }
    if (activeView === "twin") {
      return (
        <FullPageTwinView
          engineId={selectedEngine?.id || "E-003"}
          onBack={() => setActiveView("telemetry")}
        />
      );
    }
    if (activeView === "alerts") {
      return (
        <Alerts
          alertsList={alertsList}
          onMarkAllAsRead={handleMarkAllAlertsRead}
          onSelectAlert={(a) => {
            const found = enginesList.find(e => e.id === a.engine);
            if (found) handleOpenEngineDetail(found);
          }}
        />
      );
    }
    if (activeView === "maintenance") {
      return (
        <Maintenance
          workOrdersList={workOrdersList}
          onOpenNewWO={() => handleOpenCreateWO("E-003")}
          onToggleWOStatus={handleToggleWOStatus}
        />
      );
    }
    if (activeView === "simulator") {
      return <Simulator />;
    }
    if (activeView === "analytics") {
      return <Analytics enginesList={enginesList} onShowToast={showToast} />;
    }
    return (
      <Overview
        onViewChange={setActiveView}
        enginesList={enginesList}
        onSelectEngine={handleOpenEngineDetail}
        alertsList={alertsList}
      />
    );
  }, [activeView, enginesList, alertsList, workOrdersList, selectedEngine]);

  return (
    <DashboardFrame
      activeView={activeView}
      setActiveView={setActiveView}
      onSignOut={onSignOut}
      user={user}
      unreadAlertCount={unreadAlertCount}
    >
      {content}

      {/* Engine Details & Diagnostic Dossier Modal */}
      <EngineDetailModal
        engine={selectedEngine}
        isOpen={detailModalOpen}
        onClose={() => setDetailModalOpen(false)}
        onInspectTelemetry={handleInspectTelemetry}
        onCreateWO={handleOpenCreateWO}
      />

      {/* Add Aircraft & Engine Modal */}
      <AddAircraftModal
        isOpen={addAircraftOpen}
        onClose={() => setAddAircraftOpen(false)}
        onAdd={handleAddAircraft}
      />

      {/* New Work Order Modal */}
      <NewWorkOrderModal
        isOpen={newWOOpen}
        onClose={() => setNewWOOpen(false)}
        onAdd={handleAddWorkOrder}
        defaultEngine={woTargetEngine}
      />

      {/* Toast Notification Banner */}
      {toastMessage && (
        <div className="toast-notice">
          <CheckCircle2 size={16} color="#52b7e8" />
          <span>{toastMessage}</span>
        </div>
      )}
    </DashboardFrame>
  );
}

export default function Home() {
  const params = new URLSearchParams(window.location.search);
  const initialView = params.get("view");
  const demoView: View = ["overview", "registry", "telemetry", "twin", "alerts", "maintenance", "analytics", "simulator"].includes(initialView || "")
    ? (initialView as View)
    : "overview";
  const [user, setUser] = useState<any>({ full_name: "Lead Flight Operations Engineer", email: "engineer@aeris.aero", role: "Fleet Reliability Specialist", station: "BOM / DEL Operations Hub" });
  const [authenticated, setAuthenticated] = useState(params.get("demo") === "dashboard" || true);
  const [startView] = useState<View>(demoView);

  if (authenticated) {
    return (
      <Dashboard
        key={startView}
        user={user}
        initialView={startView}
        onSignOut={() => {
          setAuthenticated(false);
          setUser(null);
        }}
      />
    );
  }
  return <LoginScreen onLogin={(u) => { setUser(u); setAuthenticated(true); }} />;
}
