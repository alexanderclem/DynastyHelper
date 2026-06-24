"use client";

import { useState, useEffect, useRef } from "react";
import { store } from "@/lib/storage";
import { createClient } from "@/lib/supabase/client";

const POSITIONS = ["QB", "RB", "WR", "TE", "OL", "DL", "LB", "CB", "S", "K", "P"];
const TARGETS = { QB: 4, RB: 5, WR: 8, TE: 4, OL: 15, DL: 10, LB: 10, CB: 7, S: 6, K: 2, P: 2 };
const CLASSES = ["FR", "SO", "JR", "SR"];
const ELIG = { FR: 4, SO: 3, JR: 2, SR: 1 };
const INTEREST = ["Low", "Med", "High"];
const STATUSES = ["Target", "Committed", "Signed", "Cut"];
const DEV_TRAITS = { Slow: 1, Normal: 2, Impact: 3, Star: 4, Elite: 5 };
const DEV_LABELS = Object.keys(DEV_TRAITS);
const PORTAL_IN_STATUSES = ["Watching", "Committed", "Enrolled", "Passed"];
const PORTAL_OUT_STATUSES = ["Entered", "Transferred"];

function playerElig(p) {
  return ELIG[p.cls] + (p.isRedshirting ? 1 : 0);
}

function displayClass(p) {
  return (p.redshirt ? "RS " : "") + p.cls;
}

function projectedOvr(p, yearsOut) {
  if (!p.ovr) return null;
  const growth = DEV_TRAITS[p.dev] || DEV_TRAITS.Normal;
  return Math.min(99, p.ovr + growth * yearsOut);
}

const C = {
  bg: "#0E1116",
  panel: "#161B22",
  panel2: "#1C232B",
  border: "#2A323C",
  borderSoft: "#222A33",
  text: "#E6EDF3",
  muted: "#8B949E",
  faint: "#5B6470",
  gold: "#F5B642",
  goldDim: "#C8902F",
  blue: "#4A9EFF",
  green: "#3FB950",
  red: "#F0593E",
};

const STATUS_COLOR = { Target: C.gold, Committed: C.blue, Signed: C.green, Cut: C.faint };
const ON_ROSTER = (s) => s === "Committed" || s === "Signed";

function uid() {
  return (crypto?.randomUUID && crypto.randomUUID()) || String(Date.now() + Math.random());
}

function projectedCount(pos, k, roster, recruits) {
  const returning = roster.filter((p) => p.pos === pos && playerElig(p) > k).length;
  const incoming = k >= 1 ? recruits.filter((r) => r.pos === pos && ON_ROSTER(r.status)).length : 0;
  return returning + incoming;
}

function positionNeed(pos, roster, recruits) {
  let worst = 0;
  for (let k = 1; k <= 3; k++) {
    worst = Math.max(worst, TARGETS[pos] - projectedCount(pos, k, roster, recruits));
  }
  return worst;
}

export default function App({ userEmail }) {
  const [team, setTeam] = useState("My Program");
  const [season, setSeason] = useState(2025);
  const [roster, setRoster] = useState([]);
  const [recruits, setRecruits] = useState([]);
  const [honors, setHonors] = useState([]);
  const [schedule, setSchedule] = useState([]);
  const [portal, setPortal] = useState([]);
  const [milestones, setMilestones] = useState([]);
  const [seasonHistory, setSeasonHistory] = useState([]);
  const [budget, setBudget] = useState(50);
  const [tab, setTab] = useState("roster");
  const [loaded, setLoaded] = useState(false);
  const hydrated = useRef(false);

  async function signOut() {
    try {
      await createClient().auth.signOut();
    } catch {}
    window.location.href = "/login";
  }

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const d = await store.load();
        if (alive && d) {
          setTeam(d.team ?? "My Program");
          setSeason(d.season ?? 2025);
          setRoster(d.roster ?? []);
          setRecruits(d.recruits ?? []);
          setHonors(d.honors ?? []);
          setSchedule(d.schedule ?? []);
          setPortal(d.portal ?? []);
          setMilestones(d.milestones ?? []);
          setSeasonHistory(d.seasonHistory ?? []);
          setBudget(d.budget ?? 50);
        }
      } catch (e) {
        /* first run / no saved state */
      }
      if (alive) {
        setLoaded(true);
        hydrated.current = true;
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated.current) return;
    const t = setTimeout(() => {
      store.save({ team, season, roster, recruits, honors, schedule, portal, milestones, seasonHistory, budget }).catch(() => {});
    }, 800);
    return () => clearTimeout(t);
  }, [team, season, roster, recruits, honors, schedule, portal, milestones, seasonHistory, budget]);

  function addPlayer(p) {
    setRoster((r) => [...r, { id: uid(), redshirt: false, isRedshirting: false, dev: "Normal", ...p }]);
  }
  function removePlayer(id) {
    setRoster((r) => r.filter((p) => p.id !== id));
  }
  function setPlayerClass(id, cls) {
    setRoster((r) => r.map((p) => (p.id === id ? { ...p, cls } : p)));
  }
  function setPlayerDev(id, dev) {
    setRoster((r) => r.map((p) => (p.id === id ? { ...p, dev } : p)));
  }
  function toggleRedshirt(id) {
    setRoster((r) =>
      r.map((p) => {
        if (p.id !== id) return p;
        if (p.redshirt) return p;
        return { ...p, isRedshirting: !p.isRedshirting };
      })
    );
  }

  function addGame(g) {
    setSchedule((s) => [...s, { id: uid(), ...g }]);
  }
  function updateGame(id, fields) {
    setSchedule((s) => s.map((g) => (g.id === id ? { ...g, ...fields } : g)));
  }
  function removeGame(id) {
    setSchedule((s) => s.filter((g) => g.id !== id));
  }

  function addPortalPlayer(p) {
    setPortal((pr) => [...pr, { id: uid(), ...p }]);
  }
  function updatePortalPlayer(id, fields) {
    setPortal((pr) => pr.map((p) => (p.id === id ? { ...p, ...fields } : p)));
  }
  function removePortalPlayer(id) {
    setPortal((pr) => pr.filter((p) => p.id !== id));
  }

  function addMilestone(text) {
    setMilestones((m) => [...m, { id: uid(), season, text, auto: false }]);
  }
  function removeMilestone(id) {
    setMilestones((m) => m.filter((ms) => ms.id !== id));
  }
  function addToHonors(player, stats, notes) {
    setHonors((h) => [
      ...h,
      {
        id: uid(),
        name: player.name,
        pos: player.pos,
        ovr: player.ovr,
        seasons: `${season - ELIG[player.cls]}–${season}`,
        redshirt: player.redshirt,
        stats: stats || "",
        notes: notes || "",
        inductedSeason: season,
      },
    ]);
  }
  function removeHonor(id) {
    setHonors((h) => h.filter((p) => p.id !== id));
  }
  function updateHonor(id, field, value) {
    setHonors((h) => h.map((p) => (p.id === id ? { ...p, [field]: value } : p)));
  }

  function addRecruit(rc) {
    setRecruits((r) => [...r, { id: uid(), ...rc }]);
  }
  function removeRecruit(id) {
    setRecruits((r) => r.filter((p) => p.id !== id));
  }
  function setRecruitStatus(id, status) {
    setRecruits((r) => r.map((p) => (p.id === id ? { ...p, status } : p)));
  }

  function advanceSeason() {
    // Archive season
    const wins = schedule.filter((g) => g.result === "W").length;
    const losses = schedule.filter((g) => g.result === "L").length;
    if (schedule.length > 0) {
      setSeasonHistory((h) => [...h, { season, wins, losses, schedule: [...schedule] }]);
    }

    // Auto milestones
    const autoMs = [];
    if (schedule.length > 0) {
      autoMs.push({ id: uid(), season, text: `${wins}-${losses} season`, auto: true });
      if (losses === 0 && wins > 0) autoMs.push({ id: uid(), season, text: "Undefeated season", auto: true });
      if (wins >= 10) autoMs.push({ id: uid(), season, text: `${wins}-win season`, auto: true });
    }
    const signedCount = recruits.filter((r) => ON_ROSTER(r.status)).length;
    if (signedCount >= 15) autoMs.push({ id: uid(), season, text: `Signed ${signedCount} recruits`, auto: true });
    if (autoMs.length > 0) setMilestones((m) => [...m, ...autoMs]);

    // Incoming recruits
    const incomingRecruits = recruits
      .filter((r) => ON_ROSTER(r.status))
      .map((r) => ({ id: uid(), name: r.name, pos: r.pos, cls: "FR", ovr: null, redshirt: false, isRedshirting: false, dev: "Normal" }));

    // Incoming transfers
    const incomingTransfers = portal
      .filter((p) => p.direction === "incoming" && (p.status === "Committed" || p.status === "Enrolled"))
      .map((p) => ({ id: uid(), name: p.name, pos: p.pos, cls: p.cls || "SO", ovr: p.ovr || null, redshirt: false, isRedshirting: false, dev: p.dev || "Normal" }));

    // Outgoing transfers removed
    const outgoingIds = new Set(portal.filter((p) => p.direction === "outgoing").map((p) => p.playerId));

    // Advance roster
    const survivors = roster
      .filter((p) => !outgoingIds.has(p.id))
      .filter((p) => p.isRedshirting || p.cls !== "SR")
      .map((p) => {
        if (p.isRedshirting) {
          return { ...p, redshirt: true, isRedshirting: false };
        }
        // Apply dev growth
        const growth = DEV_TRAITS[p.dev] || DEV_TRAITS.Normal;
        const newOvr = p.ovr ? Math.min(99, p.ovr + growth) : null;
        return { ...p, cls: p.cls === "JR" ? "SR" : p.cls === "SO" ? "JR" : "SO", ovr: newOvr };
      });

    setRoster([...survivors, ...incomingRecruits, ...incomingTransfers]);
    setRecruits([]);
    setSchedule([]);
    setPortal([]);
    setSeason((s) => s + 1);
  }

  const allocated = recruits
    .filter((r) => r.status === "Target" || r.status === "Committed")
    .reduce((s, r) => s + (Number(r.hours) || 0), 0);

  return (
    <div style={{ background: C.bg, minHeight: "100vh", color: C.text, fontFamily: "Inter, system-ui, sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Oswald:wght@400;500;600;700&family=Inter:wght@400;500;600&display=swap');
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { height: 8px; width: 8px; }
        ::-webkit-scrollbar-thumb { background: ${C.border}; border-radius: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        input, select { outline: none; }
        input:focus, select:focus { border-color: ${C.gold} !important; }
        .cfb-btn { transition: background .12s, border-color .12s, transform .06s; }
        .cfb-btn:hover { background: ${C.panel2}; border-color: ${C.border}; }
        .cfb-btn:active { transform: scale(.98); }
        .cfb-row:hover { background: ${C.panel2}; }
        .osw { font-family: Oswald, sans-serif; }
      `}</style>

      <div style={{ maxWidth: 1140, margin: "0 auto", padding: "0 20px 80px" }}>
        <AccountBar email={userEmail} onSignOut={signOut} loaded={loaded} />
        <Header
          team={team}
          setTeam={setTeam}
          season={season}
          roster={roster}
          recruits={recruits}
          onAdvance={advanceSeason}
        />

        <div style={{ display: "flex", gap: 8, margin: "20px 0 24px", flexWrap: "wrap" }}>
          <Tab label="Roster" active={tab === "roster"} onClick={() => setTab("roster")} />
          <Tab label="Depth Chart" active={tab === "depth"} onClick={() => setTab("depth")} />
          <Tab label="Recruiting" active={tab === "recruiting"} onClick={() => setTab("recruiting")} />
          <Tab label="Portal" active={tab === "portal"} onClick={() => setTab("portal")} />
          <Tab label="Schedule" active={tab === "schedule"} onClick={() => setTab("schedule")} />
          <Tab label="Ring of Honor" active={tab === "honors"} onClick={() => setTab("honors")} />
        </div>

        {tab === "roster" ? (
          <RosterTab
            roster={roster}
            recruits={recruits}
            addPlayer={addPlayer}
            removePlayer={removePlayer}
            setPlayerClass={setPlayerClass}
            setPlayerDev={setPlayerDev}
            toggleRedshirt={toggleRedshirt}
            onHonor={addToHonors}
          />
        ) : tab === "depth" ? (
          <DepthChartTab roster={roster} recruits={recruits} />
        ) : tab === "portal" ? (
          <PortalTab
            portal={portal}
            roster={roster}
            onAdd={addPortalPlayer}
            onUpdate={updatePortalPlayer}
            onRemove={removePortalPlayer}
          />
        ) : tab === "schedule" ? (
          <SeasonTab
            schedule={schedule}
            seasonHistory={seasonHistory}
            milestones={milestones}
            season={season}
            onAddGame={addGame}
            onUpdateGame={updateGame}
            onRemoveGame={removeGame}
            onAddMilestone={addMilestone}
            onRemoveMilestone={removeMilestone}
          />
        ) : tab === "honors" ? (
          <HonorsTab
            honors={honors}
            roster={roster}
            season={season}
            onAdd={addToHonors}
            onRemove={removeHonor}
            onUpdate={updateHonor}
          />
        ) : (
          <RecruitingTab
            roster={roster}
            recruits={recruits}
            addRecruit={addRecruit}
            removeRecruit={removeRecruit}
            setRecruitStatus={setRecruitStatus}
            budget={budget}
            setBudget={setBudget}
            allocated={allocated}
          />
        )}
      </div>
    </div>
  );
}

function AccountBar({ email, onSignOut, loaded }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "flex-end",
        gap: 12,
        padding: "10px 0 0",
        fontSize: 12,
        color: C.muted,
      }}
    >
      <span style={{ color: loaded ? C.green : C.faint }}>
        {loaded ? "Synced" : "Loading..."}
      </span>
      {email && <span>{email}</span>}
      <button
        onClick={onSignOut}
        className="cfb-btn"
        style={{
          background: "transparent",
          border: `1px solid ${C.border}`,
          color: C.muted,
          padding: "4px 12px",
          borderRadius: 6,
          fontSize: 12,
          cursor: "pointer",
        }}
      >
        Sign out
      </button>
    </div>
  );
}

function Header({ team, setTeam, season, roster, recruits, onAdvance }) {
  const committed = recruits.filter((r) => ON_ROSTER(r.status)).length;
  const totalNeed = POSITIONS.reduce((s, p) => s + (positionNeed(p, roster, recruits) > 0 ? 1 : 0), 0);
  return (
    <div
      style={{
        paddingTop: 28,
        borderBottom: `1px solid ${C.borderSoft}`,
        paddingBottom: 20,
        backgroundImage: `repeating-linear-gradient(90deg, transparent, transparent 58px, ${C.gold}14 58px, ${C.gold}14 60px)`,
        backgroundPosition: "top",
        backgroundSize: "100% 6px",
        backgroundRepeat: "repeat-x",
      }}
    >
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", flexWrap: "wrap", gap: 16 }}>
        <div>
          <div className="osw" style={{ fontSize: 11, letterSpacing: 3, color: C.gold, textTransform: "uppercase", marginBottom: 4 }}>
            Dynasty War Room · {season} Season
          </div>
          <input
            value={team}
            onChange={(e) => setTeam(e.target.value)}
            className="osw"
            style={{
              background: "transparent",
              border: "none",
              borderBottom: `1px dashed transparent`,
              color: C.text,
              fontSize: 40,
              fontWeight: 700,
              textTransform: "uppercase",
              letterSpacing: 1,
              padding: 0,
              width: "min(560px, 70vw)",
            }}
            onFocus={(e) => (e.target.style.borderBottom = `1px dashed ${C.border}`)}
            onBlur={(e) => (e.target.style.borderBottom = "1px dashed transparent")}
          />
        </div>
        <div style={{ display: "flex", gap: 18, alignItems: "center" }}>
          <Stat label="Scholarships" value={roster.length} />
          <Stat label="Committed" value={committed} color={C.blue} />
          <Stat label="Need Spots" value={totalNeed} color={totalNeed > 0 ? C.red : C.green} />
          <button
            className="cfb-btn osw"
            onClick={() => {
              if (window.confirm("Advance season? Seniors graduate, classes move up, and committed/signed recruits join the roster as freshmen. The recruiting board resets.")) onAdvance();
            }}
            style={{
              background: C.gold,
              color: "#1A1205",
              border: "none",
              padding: "10px 16px",
              borderRadius: 6,
              fontWeight: 600,
              fontSize: 13,
              letterSpacing: 1,
              textTransform: "uppercase",
              cursor: "pointer",
            }}
          >
            Advance Season ▸
          </button>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, color }) {
  return (
    <div style={{ textAlign: "right" }}>
      <div className="osw" style={{ fontSize: 28, fontWeight: 600, color: color || C.text, lineHeight: 1 }}>
        {value}
      </div>
      <div style={{ fontSize: 10, color: C.muted, textTransform: "uppercase", letterSpacing: 1, marginTop: 2 }}>{label}</div>
    </div>
  );
}

function Tab({ label, active, onClick }) {
  return (
    <button
      onClick={onClick}
      className="osw"
      style={{
        background: active ? C.panel : "transparent",
        color: active ? C.text : C.muted,
        border: `1px solid ${active ? C.border : "transparent"}`,
        borderBottom: active ? `2px solid ${C.gold}` : `1px solid transparent`,
        padding: "9px 18px",
        borderRadius: "6px 6px 0 0",
        fontSize: 14,
        fontWeight: 500,
        letterSpacing: 1,
        textTransform: "uppercase",
        cursor: "pointer",
      }}
    >
      {label}
    </button>
  );
}

const inputStyle = {
  background: C.bg,
  border: `1px solid ${C.border}`,
  color: C.text,
  padding: "8px 10px",
  borderRadius: 6,
  fontSize: 14,
  fontFamily: "Inter, sans-serif",
};

function RosterTab({ roster, recruits, addPlayer, removePlayer, setPlayerClass, setPlayerDev, toggleRedshirt, onHonor }) {
  const [name, setName] = useState("");
  const [pos, setPos] = useState("QB");
  const [cls, setCls] = useState("FR");
  const [ovr, setOvr] = useState("");
  const [dev, setDev] = useState("Normal");
  const [rs, setRs] = useState(false);

  function submit() {
    if (!name.trim()) return;
    addPlayer({ name: name.trim(), pos, cls, ovr: ovr ? Number(ovr) : null, dev, isRedshirting: rs });
    setName("");
    setOvr("");
    setDev("Normal");
    setRs(false);
  }

  return (
    <div>
      <Panel title="Add Player">
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <input
            placeholder="Player name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && submit()}
            style={{ ...inputStyle, flex: "1 1 200px" }}
          />
          <select value={pos} onChange={(e) => setPos(e.target.value)} style={inputStyle}>
            {POSITIONS.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
          <select value={cls} onChange={(e) => setCls(e.target.value)} style={inputStyle}>
            {CLASSES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <input
            placeholder="OVR"
            value={ovr}
            onChange={(e) => setOvr(e.target.value.replace(/\D/g, ""))}
            onKeyDown={(e) => e.key === "Enter" && submit()}
            style={{ ...inputStyle, width: 72 }}
          />
          <select value={dev} onChange={(e) => setDev(e.target.value)} style={{ ...inputStyle, width: 90 }} title="Development trait">
            {DEV_LABELS.map((d) => (
              <option key={d}>{d}</option>
            ))}
          </select>
          <button
            onClick={() => setRs(!rs)}
            className="cfb-btn osw"
            title="Redshirting this season"
            style={{
              background: rs ? C.red + "22" : "transparent",
              border: `1px solid ${rs ? C.red : C.border}`,
              color: rs ? C.red : C.faint,
              padding: "7px 10px",
              borderRadius: 6,
              fontSize: 11,
              fontWeight: 600,
              letterSpacing: 1,
              cursor: "pointer",
            }}
          >
            RS
          </button>
          <button className="cfb-btn" onClick={submit} style={addBtnStyle}>
            Add
          </button>
        </div>
      </Panel>

      <SectionLabel>Roster Needs · Projected Scholarship Depth</SectionLabel>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(168px, 1fr))", gap: 10 }}>
        {POSITIONS.map((p) => (
          <NeedCard key={p} pos={p} roster={roster} recruits={recruits} />
        ))}
      </div>

      <SectionLabel>Roster ({roster.length})</SectionLabel>
      {roster.length === 0 ? (
        <Empty text="No players yet. Add your depth chart above to see projected needs." />
      ) : (
        <div style={{ display: "grid", gap: 14 }}>
          {POSITIONS.filter((p) => roster.some((r) => r.pos === p)).map((p) => (
            <PosGroup key={p} pos={p} players={roster.filter((r) => r.pos === p)} onClass={setPlayerClass} onDev={setPlayerDev} onRemove={removePlayer} onToggleRedshirt={toggleRedshirt} onHonor={onHonor} />
          ))}
        </div>
      )}
    </div>
  );
}

function NeedCard({ pos, roster, recruits }) {
  const need = positionNeed(pos, roster, recruits);
  const years = [0, 1, 2, 3].map((k) => projectedCount(pos, k, roster, recruits));
  const labels = ["Now", "+1", "+2", "+3"];
  return (
    <div
      style={{
        background: C.panel,
        border: `1px solid ${need > 0 ? C.red + "66" : C.border}`,
        borderRadius: 8,
        padding: "12px 12px 10px",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
        <span className="osw" style={{ fontSize: 22, fontWeight: 600 }}>
          {pos}
        </span>
        {need > 0 ? (
          <span className="osw" style={{ fontSize: 10, color: C.red, border: `1px solid ${C.red}66`, padding: "2px 6px", borderRadius: 4, letterSpacing: 1 }}>
            NEED {need}
          </span>
        ) : (
          <span style={{ fontSize: 10, color: C.green, letterSpacing: 1 }}>SET</span>
        )}
      </div>
      <div style={{ display: "flex", gap: 4 }}>
        {years.map((v, i) => {
          const short = v < TARGETS[pos];
          return (
            <div key={i} style={{ flex: 1, textAlign: "center" }}>
              <div
                className="osw"
                style={{
                  fontSize: 16,
                  fontWeight: 600,
                  color: short ? C.red : C.text,
                  background: C.bg,
                  borderRadius: 4,
                  padding: "4px 0",
                  border: `1px solid ${short ? C.red + "44" : C.borderSoft}`,
                }}
              >
                {v}
              </div>
              <div style={{ fontSize: 9, color: C.faint, marginTop: 3, letterSpacing: 0.5 }}>{labels[i]}</div>
            </div>
          );
        })}
      </div>
      <div style={{ fontSize: 10, color: C.muted, marginTop: 7, textAlign: "right" }}>target {TARGETS[pos]}</div>
    </div>
  );
}

function PosGroup({ pos, players, onClass, onDev, onRemove, onToggleRedshirt, onHonor }) {
  const sorted = [...players].sort((a, b) => (b.ovr || 0) - (a.ovr || 0));
  return (
    <div style={{ background: C.panel, border: `1px solid ${C.border}`, borderRadius: 8, overflow: "hidden" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 12px", background: C.panel2, borderBottom: `1px solid ${C.border}` }}>
        <span className="osw" style={{ fontSize: 16, fontWeight: 600, color: C.gold }}>
          {pos}
        </span>
        <span style={{ fontSize: 11, color: C.muted }}>
          {players.length} / {TARGETS[pos]}
        </span>
      </div>
      <div>
        {sorted.map((p) => {
          const proj1 = projectedOvr(p, 1);
          return (
          <div key={p.id} className="cfb-row" style={{ display: "flex", alignItems: "center", gap: 10, padding: "7px 12px", borderBottom: `1px solid ${C.borderSoft}`, opacity: p.isRedshirting ? 0.7 : 1 }}>
            <span style={{ flex: 1, fontSize: 14 }}>
              {p.name}
              {p.isRedshirting && (
                <span className="osw" style={{ fontSize: 9, color: C.red, background: C.red + "18", padding: "1px 5px", borderRadius: 3, marginLeft: 8, letterSpacing: 0.5 }}>
                  REDSHIRTING
                </span>
              )}
            </span>
            <span className="osw" style={{ width: 56, textAlign: "center", fontSize: 15, color: p.ovr ? C.text : C.faint }}>
              {p.ovr || "—"}
              {proj1 && proj1 !== p.ovr && <span style={{ fontSize: 10, color: C.green, marginLeft: 2 }}>+{proj1 - p.ovr}</span>}
            </span>
            <select
              value={p.dev || "Normal"}
              onChange={(e) => onDev(p.id, e.target.value)}
              style={{ ...inputStyle, padding: "3px 5px", fontSize: 10, width: 72 }}
              title="Development trait"
            >
              {DEV_LABELS.map((d) => (
                <option key={d}>{d}</option>
              ))}
            </select>
            <span className="osw" style={{ width: 48, textAlign: "center", fontSize: 12, color: C.muted }}>
              {displayClass(p)}
            </span>
            <button
              onClick={() => onToggleRedshirt(p.id)}
              className="cfb-btn osw"
              title={p.redshirt ? "Already used redshirt" : p.isRedshirting ? "Cancel redshirt" : "Redshirt this season"}
              style={{
                background: p.isRedshirting ? C.red + "22" : "transparent",
                border: `1px solid ${p.isRedshirting ? C.red : p.redshirt ? C.faint + "44" : C.border}`,
                color: p.isRedshirting ? C.red : p.redshirt ? C.faint : C.muted,
                padding: "3px 7px",
                borderRadius: 4,
                fontSize: 10,
                fontWeight: 600,
                letterSpacing: 0.5,
                cursor: p.redshirt ? "not-allowed" : "pointer",
                opacity: p.redshirt ? 0.4 : 1,
              }}
            >
              RS
            </button>
            <select
              value={p.cls}
              onChange={(e) => onClass(p.id, e.target.value)}
              style={{ ...inputStyle, padding: "4px 6px", fontSize: 12, width: 64 }}
            >
              {CLASSES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <button
              onClick={() => { if (window.confirm(`Add ${p.name} to Ring of Honor?`)) onHonor(p); }}
              className="cfb-btn"
              title="Add to Ring of Honor"
              style={{
                ...delBtnStyle,
                color: C.gold,
                borderColor: C.gold + "44",
                fontSize: 11,
              }}
              aria-label="Add to Ring of Honor"
            >
              ★
            </button>
            <button onClick={() => onRemove(p.id)} className="cfb-btn" style={delBtnStyle} aria-label="Remove player">
              ✕
            </button>
          </div>
          );
        })}
      </div>
    </div>
  );
}

function RecruitingTab({ roster, recruits, addRecruit, removeRecruit, setRecruitStatus, budget, setBudget, allocated }) {
  const [name, setName] = useState("");
  const [pos, setPos] = useState("QB");
  const [stars, setStars] = useState(3);
  const [interest, setInterest] = useState("Med");
  const [hours, setHours] = useState("");
  const [status, setStatus] = useState("Target");

  function submit() {
    if (!name.trim()) return;
    addRecruit({ name: name.trim(), pos, stars: Number(stars), interest, hours: hours ? Number(hours) : 0, status });
    setName("");
    setHours("");
  }

  const order = { Target: 0, Committed: 1, Signed: 2, Cut: 3 };
  const sorted = [...recruits].sort((a, b) => {
    if (order[a.status] !== order[b.status]) return order[a.status] - order[b.status];
    const na = positionNeed(a.pos, roster, recruits);
    const nb = positionNeed(b.pos, roster, recruits);
    if (na !== nb) return nb - na;
    return b.stars - a.stars;
  });

  const over = allocated > budget;

  return (
    <div>
      <Panel title="Add Recruit">
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <input
            placeholder="Recruit name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && submit()}
            style={{ ...inputStyle, flex: "1 1 180px" }}
          />
          <select value={pos} onChange={(e) => setPos(e.target.value)} style={inputStyle}>
            {POSITIONS.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
          <select value={stars} onChange={(e) => setStars(e.target.value)} style={inputStyle}>
            {[5, 4, 3, 2, 1].map((s) => (
              <option key={s} value={s}>
                {s}★
              </option>
            ))}
          </select>
          <select value={interest} onChange={(e) => setInterest(e.target.value)} style={inputStyle} title="Their interest in you">
            {INTEREST.map((i) => (
              <option key={i}>{i}</option>
            ))}
          </select>
          <input
            placeholder="Hrs/wk"
            value={hours}
            onChange={(e) => setHours(e.target.value.replace(/\D/g, ""))}
            onKeyDown={(e) => e.key === "Enter" && submit()}
            style={{ ...inputStyle, width: 76 }}
          />
          <select value={status} onChange={(e) => setStatus(e.target.value)} style={inputStyle}>
            {STATUSES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <button className="cfb-btn" onClick={submit} style={addBtnStyle}>
            Add
          </button>
        </div>
      </Panel>

      <div style={{ display: "flex", gap: 10, alignItems: "center", margin: "18px 0 6px", flexWrap: "wrap" }}>
        <span style={{ fontSize: 12, color: C.muted }}>Weekly hours budget</span>
        <input
          value={budget}
          onChange={(e) => setBudget(Number(e.target.value.replace(/\D/g, "")) || 0)}
          style={{ ...inputStyle, width: 70, padding: "5px 8px" }}
        />
        <div style={{ flex: 1, minWidth: 160, height: 8, background: C.bg, borderRadius: 4, border: `1px solid ${C.border}`, overflow: "hidden" }}>
          <div
            style={{
              width: `${Math.min(100, budget ? (allocated / budget) * 100 : 0)}%`,
              height: "100%",
              background: over ? C.red : C.gold,
            }}
          />
        </div>
        <span className="osw" style={{ fontSize: 14, color: over ? C.red : C.text }}>
          {allocated} / {budget} hrs
        </span>
      </div>
      {over && (
        <div style={{ fontSize: 12, color: C.red, marginBottom: 10 }}>
          Over budget. Trim hours on low-interest targets or cut recruits who aren't filling a need.
        </div>
      )}

      <SectionLabel>Board ({recruits.length})</SectionLabel>
      {recruits.length === 0 ? (
        <Empty text="No recruits yet. Add prospects above. Targets at a position with a NEED get flagged automatically." />
      ) : (
        <div style={{ background: C.panel, border: `1px solid ${C.border}`, borderRadius: 8, overflow: "hidden" }}>
          <div style={{ display: "flex", padding: "8px 12px", background: C.panel2, borderBottom: `1px solid ${C.border}`, fontSize: 10, color: C.muted, letterSpacing: 1, textTransform: "uppercase" }}>
            <span style={{ flex: 1 }}>Recruit</span>
            <span style={{ width: 44, textAlign: "center" }}>Pos</span>
            <span style={{ width: 40, textAlign: "center" }}>★</span>
            <span style={{ width: 60, textAlign: "center" }}>Interest</span>
            <span style={{ width: 56, textAlign: "center" }}>Hrs</span>
            <span style={{ width: 84, textAlign: "center" }}>Fit</span>
            <span style={{ width: 116, textAlign: "center" }}>Status</span>
            <span style={{ width: 30 }} />
          </div>
          {sorted.map((r) => {
            const need = positionNeed(r.pos, roster, recruits);
            const fills = need > 0;
            const inefficient = r.status === "Target" && r.interest === "Low" && (Number(r.hours) || 0) >= 8;
            const dim = r.status === "Cut";
            return (
              <div key={r.id} className="cfb-row" style={{ display: "flex", alignItems: "center", padding: "8px 12px", borderBottom: `1px solid ${C.borderSoft}`, opacity: dim ? 0.5 : 1 }}>
                <span style={{ flex: 1, fontSize: 14 }}>
                  {r.name}
                  {inefficient && <span style={{ fontSize: 10, color: C.red, marginLeft: 8 }}>spread thin</span>}
                </span>
                <span className="osw" style={{ width: 44, textAlign: "center", color: C.gold }}>{r.pos}</span>
                <span className="osw" style={{ width: 40, textAlign: "center" }}>{r.stars}</span>
                <span style={{ width: 60, textAlign: "center", fontSize: 12, color: r.interest === "High" ? C.green : r.interest === "Low" ? C.faint : C.muted }}>
                  {r.interest}
                </span>
                <span className="osw" style={{ width: 56, textAlign: "center", fontSize: 13 }}>{r.hours || 0}</span>
                <span style={{ width: 84, textAlign: "center" }}>
                  {fills ? (
                    <span className="osw" style={{ fontSize: 10, color: C.green, border: `1px solid ${C.green}55`, padding: "2px 6px", borderRadius: 4, letterSpacing: 0.5 }}>
                      FILLS +{need}
                    </span>
                  ) : (
                    <span style={{ fontSize: 11, color: C.faint }}>depth</span>
                  )}
                </span>
                <select
                  value={r.status}
                  onChange={(e) => setRecruitStatus(r.id, e.target.value)}
                  style={{ ...inputStyle, width: 110, padding: "4px 6px", fontSize: 12, color: STATUS_COLOR[r.status], borderColor: STATUS_COLOR[r.status] + "66" }}
                >
                  {STATUSES.map((s) => (
                    <option key={s} style={{ color: C.text }}>
                      {s}
                    </option>
                  ))}
                </select>
                <button onClick={() => removeRecruit(r.id)} className="cfb-btn" style={{ ...delBtnStyle, marginLeft: 8 }} aria-label="Remove recruit">
                  ✕
                </button>
              </div>
            );
          })}
        </div>
      )}

      <div style={{ fontSize: 12, color: C.muted, marginTop: 14, lineHeight: 1.6 }}>
        <strong style={{ color: C.text, fontWeight: 600 }}>How fit works:</strong> a recruit is flagged FILLS when your projected scholarship depth at that
        position drops below target in any of the next three seasons (committed and signed recruits are already counted). Everything else is depth.
        Commit hard to high-interest recruits who fill needs, cut low-interest prospects who only add depth, monitor the rest.
      </div>
    </div>
  );
}

function PortalTab({ portal, roster, onAdd, onUpdate, onRemove }) {
  const [dir, setDir] = useState("incoming");
  const [name, setName] = useState("");
  const [pos, setPos] = useState("QB");
  const [cls, setCls] = useState("SO");
  const [ovr, setOvr] = useState("");
  const [dev, setDev] = useState("Normal");
  const [school, setSchool] = useState("");
  const [selOutgoing, setSelOutgoing] = useState("");

  function submitIncoming() {
    if (!name.trim()) return;
    onAdd({ name: name.trim(), pos, cls, ovr: ovr ? Number(ovr) : null, dev, school, direction: "incoming", status: "Watching" });
    setName(""); setOvr(""); setSchool("");
  }

  function submitOutgoing() {
    const player = roster.find((p) => p.id === selOutgoing);
    if (!player) return;
    onAdd({ name: player.name, pos: player.pos, cls: player.cls, ovr: player.ovr, dev: player.dev, playerId: player.id, direction: "outgoing", status: "Entered", school: "" });
    setSelOutgoing("");
  }

  const incoming = portal.filter((p) => p.direction === "incoming");
  const outgoing = portal.filter((p) => p.direction === "outgoing");
  const outgoingIds = new Set(outgoing.map((p) => p.playerId));

  return (
    <div>
      <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        <button className="cfb-btn osw" onClick={() => setDir("incoming")} style={{ background: dir === "incoming" ? C.panel : "transparent", color: dir === "incoming" ? C.text : C.muted, border: `1px solid ${dir === "incoming" ? C.border : "transparent"}`, padding: "6px 14px", borderRadius: 6, fontSize: 12, letterSpacing: 1, textTransform: "uppercase", cursor: "pointer" }}>
          Incoming
        </button>
        <button className="cfb-btn osw" onClick={() => setDir("outgoing")} style={{ background: dir === "outgoing" ? C.panel : "transparent", color: dir === "outgoing" ? C.text : C.muted, border: `1px solid ${dir === "outgoing" ? C.border : "transparent"}`, padding: "6px 14px", borderRadius: 6, fontSize: 12, letterSpacing: 1, textTransform: "uppercase", cursor: "pointer" }}>
          Outgoing
        </button>
      </div>

      {dir === "incoming" ? (
        <>
          <Panel title="Add Incoming Transfer">
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
              <input placeholder="Player name" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && submitIncoming()} style={{ ...inputStyle, flex: "1 1 160px" }} />
              <select value={pos} onChange={(e) => setPos(e.target.value)} style={inputStyle}>
                {POSITIONS.map((p) => <option key={p}>{p}</option>)}
              </select>
              <select value={cls} onChange={(e) => setCls(e.target.value)} style={inputStyle}>
                {CLASSES.map((c) => <option key={c}>{c}</option>)}
              </select>
              <input placeholder="OVR" value={ovr} onChange={(e) => setOvr(e.target.value.replace(/\D/g, ""))} onKeyDown={(e) => e.key === "Enter" && submitIncoming()} style={{ ...inputStyle, width: 64 }} />
              <select value={dev} onChange={(e) => setDev(e.target.value)} style={{ ...inputStyle, width: 90 }}>
                {DEV_LABELS.map((d) => <option key={d}>{d}</option>)}
              </select>
              <input placeholder="From school" value={school} onChange={(e) => setSchool(e.target.value)} onKeyDown={(e) => e.key === "Enter" && submitIncoming()} style={{ ...inputStyle, flex: "1 1 120px" }} />
              <button className="cfb-btn" onClick={submitIncoming} style={addBtnStyle}>Add</button>
            </div>
          </Panel>

          <SectionLabel>Incoming Transfers ({incoming.length})</SectionLabel>
          {incoming.length === 0 ? (
            <Empty text="No incoming transfer targets. Add players from the portal above." />
          ) : (
            <div style={{ background: C.panel, border: `1px solid ${C.border}`, borderRadius: 8, overflow: "hidden" }}>
              <div style={{ display: "flex", padding: "8px 12px", background: C.panel2, borderBottom: `1px solid ${C.border}`, fontSize: 10, color: C.muted, letterSpacing: 1, textTransform: "uppercase" }}>
                <span style={{ flex: 1 }}>Name</span>
                <span style={{ width: 44, textAlign: "center" }}>Pos</span>
                <span style={{ width: 44, textAlign: "center" }}>OVR</span>
                <span style={{ width: 44, textAlign: "center" }}>Class</span>
                <span style={{ width: 70, textAlign: "center" }}>Dev</span>
                <span style={{ width: 100, textAlign: "center" }}>From</span>
                <span style={{ width: 110, textAlign: "center" }}>Status</span>
                <span style={{ width: 30 }} />
              </div>
              {incoming.map((p) => {
                const dim = p.status === "Passed";
                return (
                  <div key={p.id} className="cfb-row" style={{ display: "flex", alignItems: "center", padding: "8px 12px", borderBottom: `1px solid ${C.borderSoft}`, opacity: dim ? 0.5 : 1 }}>
                    <span style={{ flex: 1, fontSize: 14 }}>{p.name}</span>
                    <span className="osw" style={{ width: 44, textAlign: "center", color: C.gold }}>{p.pos}</span>
                    <span className="osw" style={{ width: 44, textAlign: "center" }}>{p.ovr || "—"}</span>
                    <span className="osw" style={{ width: 44, textAlign: "center", fontSize: 12, color: C.muted }}>{p.cls}</span>
                    <span style={{ width: 70, textAlign: "center", fontSize: 11, color: p.dev === "Elite" ? C.gold : p.dev === "Star" ? C.green : C.muted }}>{p.dev || "Normal"}</span>
                    <span style={{ width: 100, textAlign: "center", fontSize: 12, color: C.faint }}>{p.school || "—"}</span>
                    <select value={p.status} onChange={(e) => onUpdate(p.id, { status: e.target.value })} style={{ ...inputStyle, width: 110, padding: "4px 6px", fontSize: 12 }}>
                      {PORTAL_IN_STATUSES.map((s) => <option key={s}>{s}</option>)}
                    </select>
                    <button onClick={() => onRemove(p.id)} className="cfb-btn" style={{ ...delBtnStyle, marginLeft: 8 }}>✕</button>
                  </div>
                );
              })}
            </div>
          )}
        </>
      ) : (
        <>
          <Panel title="Mark Player as Entering Portal">
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
              <select value={selOutgoing} onChange={(e) => setSelOutgoing(e.target.value)} style={{ ...inputStyle, flex: "1 1 250px" }}>
                <option value="">Select player...</option>
                {roster.filter((p) => !outgoingIds.has(p.id)).map((p) => (
                  <option key={p.id} value={p.id}>{p.name} — {p.pos} {displayClass(p)} {p.ovr ? `(${p.ovr})` : ""}</option>
                ))}
              </select>
              <button className="cfb-btn" onClick={submitOutgoing} style={addBtnStyle}>Enter Portal</button>
            </div>
          </Panel>

          <SectionLabel>Outgoing ({outgoing.length})</SectionLabel>
          {outgoing.length === 0 ? (
            <Empty text="No players in the portal. Mark roster players above to track departures." />
          ) : (
            <div style={{ background: C.panel, border: `1px solid ${C.border}`, borderRadius: 8, overflow: "hidden" }}>
              {outgoing.map((p) => (
                <div key={p.id} className="cfb-row" style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 12px", borderBottom: `1px solid ${C.borderSoft}` }}>
                  <span style={{ flex: 1, fontSize: 14 }}>{p.name}</span>
                  <span className="osw" style={{ color: C.gold }}>{p.pos}</span>
                  <span className="osw" style={{ color: C.muted, fontSize: 12 }}>{p.ovr || "—"}</span>
                  <select value={p.status} onChange={(e) => onUpdate(p.id, { status: e.target.value })} style={{ ...inputStyle, width: 120, padding: "4px 6px", fontSize: 12 }}>
                    {PORTAL_OUT_STATUSES.map((s) => <option key={s}>{s}</option>)}
                  </select>
                  <button onClick={() => onRemove(p.id)} className="cfb-btn" style={delBtnStyle}>✕</button>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function SeasonTab({ schedule, seasonHistory, milestones, season, onAddGame, onUpdateGame, onRemoveGame, onAddMilestone, onRemoveMilestone }) {
  const [opponent, setOpponent] = useState("");
  const [isHome, setIsHome] = useState(true);
  const [week, setWeek] = useState("");
  const [msText, setMsText] = useState("");

  function submitGame() {
    if (!opponent.trim()) return;
    onAddGame({ week: week ? Number(week) : schedule.length + 1, opponent: opponent.trim(), isHome, result: null, teamScore: null, oppScore: null });
    setOpponent(""); setWeek("");
  }

  function submitMilestone() {
    if (!msText.trim()) return;
    onAddMilestone(msText.trim());
    setMsText("");
  }

  const wins = schedule.filter((g) => g.result === "W").length;
  const losses = schedule.filter((g) => g.result === "L").length;
  const sorted = [...schedule].sort((a, b) => (a.week || 0) - (b.week || 0));

  return (
    <div>
      <Panel title="Add Game">
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <input placeholder="Week #" value={week} onChange={(e) => setWeek(e.target.value.replace(/\D/g, ""))} style={{ ...inputStyle, width: 72 }} />
          <input placeholder="Opponent" value={opponent} onChange={(e) => setOpponent(e.target.value)} onKeyDown={(e) => e.key === "Enter" && submitGame()} style={{ ...inputStyle, flex: "1 1 180px" }} />
          <button className="cfb-btn osw" onClick={() => setIsHome(!isHome)} style={{ background: "transparent", border: `1px solid ${C.border}`, color: isHome ? C.green : C.muted, padding: "7px 12px", borderRadius: 6, fontSize: 11, letterSpacing: 1, cursor: "pointer" }}>
            {isHome ? "HOME" : "AWAY"}
          </button>
          <button className="cfb-btn" onClick={submitGame} style={addBtnStyle}>Add</button>
        </div>
      </Panel>

      <SectionLabel>{season} Season ({wins}-{losses})</SectionLabel>
      {sorted.length === 0 ? (
        <Empty text="No games scheduled. Add your schedule above." />
      ) : (
        <div style={{ background: C.panel, border: `1px solid ${C.border}`, borderRadius: 8, overflow: "hidden" }}>
          <div style={{ display: "flex", padding: "8px 12px", background: C.panel2, borderBottom: `1px solid ${C.border}`, fontSize: 10, color: C.muted, letterSpacing: 1, textTransform: "uppercase" }}>
            <span style={{ width: 50 }}>Week</span>
            <span style={{ flex: 1 }}>Opponent</span>
            <span style={{ width: 50, textAlign: "center" }}>H/A</span>
            <span style={{ width: 60, textAlign: "center" }}>You</span>
            <span style={{ width: 60, textAlign: "center" }}>Them</span>
            <span style={{ width: 50, textAlign: "center" }}>W/L</span>
            <span style={{ width: 30 }} />
          </div>
          {sorted.map((g) => (
            <div key={g.id} className="cfb-row" style={{ display: "flex", alignItems: "center", padding: "8px 12px", borderBottom: `1px solid ${C.borderSoft}` }}>
              <span className="osw" style={{ width: 50, fontSize: 14, color: C.muted }}>{g.week}</span>
              <span style={{ flex: 1, fontSize: 14 }}>
                {g.isHome ? "vs " : "@ "}{g.opponent}
              </span>
              <span style={{ width: 50, textAlign: "center", fontSize: 11, color: g.isHome ? C.green : C.muted }}>{g.isHome ? "HOME" : "AWAY"}</span>
              <input
                value={g.teamScore ?? ""}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, "");
                  const ts = val ? Number(val) : null;
                  const os = g.oppScore;
                  const result = ts !== null && os !== null ? (ts > os ? "W" : ts < os ? "L" : null) : null;
                  onUpdateGame(g.id, { teamScore: ts, result });
                }}
                placeholder="—"
                style={{ ...inputStyle, width: 52, padding: "4px 6px", fontSize: 13, textAlign: "center" }}
              />
              <input
                value={g.oppScore ?? ""}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, "");
                  const os = val ? Number(val) : null;
                  const ts = g.teamScore;
                  const result = ts !== null && os !== null ? (ts > os ? "W" : ts < os ? "L" : null) : null;
                  onUpdateGame(g.id, { oppScore: os, result });
                }}
                placeholder="—"
                style={{ ...inputStyle, width: 52, padding: "4px 6px", fontSize: 13, textAlign: "center" }}
              />
              <span className="osw" style={{ width: 50, textAlign: "center", fontSize: 16, fontWeight: 700, color: g.result === "W" ? C.green : g.result === "L" ? C.red : C.faint }}>
                {g.result || "—"}
              </span>
              <button onClick={() => onRemoveGame(g.id)} className="cfb-btn" style={delBtnStyle}>✕</button>
            </div>
          ))}
        </div>
      )}

      <SectionLabel>Program Milestones</SectionLabel>
      <Panel title="Add Milestone">
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <input placeholder="e.g. Won Conference Championship" value={msText} onChange={(e) => setMsText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && submitMilestone()} style={{ ...inputStyle, flex: 1 }} />
          <button className="cfb-btn" onClick={submitMilestone} style={addBtnStyle}>Add</button>
        </div>
      </Panel>

      {milestones.length === 0 && seasonHistory.length === 0 ? (
        <div style={{ marginTop: 12 }}>
          <Empty text="No milestones yet. Add achievements above, or they'll be auto-generated when you advance seasons." />
        </div>
      ) : (
        <div style={{ marginTop: 12 }}>
          {[...new Set([...milestones.map((m) => m.season), ...seasonHistory.map((h) => h.season)])].sort((a, b) => b - a).map((yr) => {
            const yrMs = milestones.filter((m) => m.season === yr);
            const yrHist = seasonHistory.find((h) => h.season === yr);
            return (
              <div key={yr} style={{ marginBottom: 16 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
                  <span className="osw" style={{ fontSize: 20, fontWeight: 700, color: C.gold }}>{yr}</span>
                  {yrHist && <span style={{ fontSize: 12, color: C.muted }}>({yrHist.wins}-{yrHist.losses})</span>}
                </div>
                <div style={{ borderLeft: `2px solid ${C.gold}33`, paddingLeft: 14 }}>
                  {yrMs.map((m) => (
                    <div key={m.id} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                      <span style={{ fontSize: 13, color: m.auto ? C.muted : C.text }}>{m.text}</span>
                      {m.auto && <span style={{ fontSize: 9, color: C.faint }}>auto</span>}
                      <button onClick={() => onRemoveMilestone(m.id)} className="cfb-btn" style={{ ...delBtnStyle, width: 20, height: 20, fontSize: 10 }}>✕</button>
                    </div>
                  ))}
                  {yrHist && yrHist.schedule.length > 0 && (
                    <div style={{ marginTop: 6 }}>
                      {yrHist.schedule.sort((a, b) => (a.week || 0) - (b.week || 0)).map((g, i) => (
                        <div key={i} style={{ fontSize: 11, color: C.faint, marginBottom: 2 }}>
                          Wk{g.week} {g.isHome ? "vs" : "@"} {g.opponent}
                          {g.result && <span style={{ color: g.result === "W" ? C.green : C.red, marginLeft: 4 }}>{g.result} {g.teamScore}-{g.oppScore}</span>}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function HonorsTab({ honors, roster, season, onAdd, onRemove, onUpdate }) {
  const [selPlayer, setSelPlayer] = useState("");
  const [stats, setStats] = useState("");
  const [notes, setNotes] = useState("");

  function submit() {
    const player = roster.find((p) => p.id === selPlayer);
    if (!player) return;
    onAdd(player, stats, notes);
    setSelPlayer("");
    setStats("");
    setNotes("");
  }

  return (
    <div>
      <Panel title="Induct to Ring of Honor">
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "flex-start" }}>
          <select
            value={selPlayer}
            onChange={(e) => setSelPlayer(e.target.value)}
            style={{ ...inputStyle, flex: "1 1 180px" }}
          >
            <option value="">Select player...</option>
            {roster.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} — {p.pos} {displayClass(p)} {p.ovr ? `(${p.ovr})` : ""}
              </option>
            ))}
          </select>
          <input
            placeholder="Stats (e.g. 3200 yds, 28 TD)"
            value={stats}
            onChange={(e) => setStats(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && submit()}
            style={{ ...inputStyle, flex: "1 1 200px" }}
          />
          <input
            placeholder="Achievements / Notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && submit()}
            style={{ ...inputStyle, flex: "1 1 200px" }}
          />
          <button className="cfb-btn" onClick={submit} style={addBtnStyle}>
            Induct
          </button>
        </div>
      </Panel>

      <SectionLabel>Ring of Honor ({honors.length})</SectionLabel>
      {honors.length === 0 ? (
        <Empty text="No legends yet. Induct standout players above or tap the ★ on any player in the Roster tab." />
      ) : (
        <div style={{ display: "grid", gap: 12 }}>
          {honors.map((h) => (
            <div
              key={h.id}
              style={{
                background: C.panel,
                border: `1px solid ${C.gold}33`,
                borderLeft: `3px solid ${C.gold}`,
                borderRadius: 8,
                padding: "14px 16px",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
                <div>
                  <span className="osw" style={{ fontSize: 20, fontWeight: 700, color: C.text, letterSpacing: 0.5 }}>
                    {h.name}
                  </span>
                  <div style={{ display: "flex", gap: 8, marginTop: 4, alignItems: "center" }}>
                    <span className="osw" style={{ fontSize: 12, color: C.gold, letterSpacing: 1 }}>{h.pos}</span>
                    {h.ovr && <span className="osw" style={{ fontSize: 12, color: C.muted }}>{h.ovr} OVR</span>}
                    <span style={{ fontSize: 11, color: C.faint }}>{h.seasons}</span>
                    {h.redshirt && <span style={{ fontSize: 9, color: C.faint, border: `1px solid ${C.faint}44`, padding: "1px 4px", borderRadius: 3 }}>RS</span>}
                  </div>
                </div>
                <button onClick={() => onRemove(h.id)} className="cfb-btn" style={delBtnStyle} aria-label="Remove from honors">
                  ✕
                </button>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <div>
                  <div style={{ fontSize: 10, color: C.muted, textTransform: "uppercase", letterSpacing: 1, marginBottom: 3 }}>Stats</div>
                  <input
                    value={h.stats}
                    onChange={(e) => onUpdate(h.id, "stats", e.target.value)}
                    placeholder="e.g. 3200 yds, 28 TD, 65% comp"
                    style={{ ...inputStyle, width: "100%", fontSize: 13, padding: "6px 10px" }}
                  />
                </div>
                <div>
                  <div style={{ fontSize: 10, color: C.muted, textTransform: "uppercase", letterSpacing: 1, marginBottom: 3 }}>Achievements & Notes</div>
                  <textarea
                    value={h.notes}
                    onChange={(e) => onUpdate(h.id, "notes", e.target.value)}
                    placeholder="All-American, Heisman finalist, bowl MVP..."
                    rows={2}
                    style={{
                      ...inputStyle,
                      width: "100%",
                      fontSize: 13,
                      padding: "6px 10px",
                      resize: "vertical",
                      fontFamily: "Inter, sans-serif",
                    }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function DepthChartTab({ roster, recruits }) {
  const byPos = {};
  POSITIONS.forEach((p) => {
    byPos[p] = [...roster.filter((r) => r.pos === p)].sort((a, b) => (b.ovr || 0) - (a.ovr || 0));
  });

  return (
    <div>
      <SectionLabel>Formation View</SectionLabel>
      <FormationDiagram byPos={byPos} />
      <SectionLabel>Weakness Analysis</SectionLabel>
      <WeaknessAnalysis roster={roster} recruits={recruits} />
      <SectionLabel>Full Depth Chart</SectionLabel>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 10 }}>
        {POSITIONS.map((p) => (
          <DepthCard key={p} pos={p} players={byPos[p]} />
        ))}
      </div>
    </div>
  );
}

const fieldBg = {
  background: `linear-gradient(180deg, #142814 0%, #1a321a 30%, #1a321a 70%, #142814 100%)`,
  borderRadius: 10,
  padding: "24px 16px",
  border: `1px solid #2a4a2a`,
  position: "relative",
  overflow: "hidden",
};

function FormationDiagram({ byPos }) {
  const yardLines = [20, 35, 50, 65, 80];
  return (
    <div style={fieldBg}>
      {yardLines.map((pct) => (
        <div key={pct} style={{ position: "absolute", top: `${pct}%`, left: 0, right: 0, borderTop: "1px solid #ffffff08" }} />
      ))}

      <div style={{ textAlign: "center", marginBottom: 16 }}>
        <span className="osw" style={{ color: "#ffffff55", fontSize: 11, letterSpacing: 3, textTransform: "uppercase" }}>Offense</span>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", padding: "0 12px", marginBottom: 12 }}>
        <PosSlot label="WR" player={byPos.WR?.[0]} />
        <PosSlot label="WR" player={byPos.WR?.[1]} />
        <PosSlot label="TE" player={byPos.TE?.[0]} />
        <PosSlot label="WR" player={byPos.WR?.[2]} />
      </div>

      <div style={{ display: "flex", justifyContent: "center", gap: 4, marginBottom: 12 }}>
        {[0, 1, 2, 3, 4].map((i) => (
          <PosSlot key={i} label={i === 2 ? "C" : "OL"} player={byPos.OL?.[i]} compact />
        ))}
      </div>

      <div style={{ display: "flex", justifyContent: "center", marginBottom: 8 }}>
        <PosSlot label="QB" player={byPos.QB?.[0]} highlight />
      </div>

      <div style={{ display: "flex", justifyContent: "center", gap: 16, marginBottom: 20 }}>
        <PosSlot label="RB" player={byPos.RB?.[0]} />
        {byPos.RB?.[1] && <PosSlot label="RB" player={byPos.RB?.[1]} />}
      </div>

      <div style={{ borderTop: "2px dashed #ffffff12", margin: "4px 0 20px" }} />

      <div style={{ textAlign: "center", marginBottom: 16 }}>
        <span className="osw" style={{ color: "#ffffff55", fontSize: 11, letterSpacing: 3, textTransform: "uppercase" }}>Defense</span>
      </div>

      <div style={{ display: "flex", justifyContent: "center", gap: 8, marginBottom: 12 }}>
        {[0, 1, 2, 3].map((i) => (
          <PosSlot key={i} label="DL" player={byPos.DL?.[i]} />
        ))}
      </div>

      <div style={{ display: "flex", justifyContent: "center", gap: 20, marginBottom: 12 }}>
        {[0, 1, 2].map((i) => (
          <PosSlot key={i} label="LB" player={byPos.LB?.[i]} />
        ))}
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", padding: "0 24px", marginBottom: 20 }}>
        <PosSlot label="CB" player={byPos.CB?.[0]} />
        <PosSlot label="S" player={byPos.S?.[0]} />
        <PosSlot label="S" player={byPos.S?.[1]} />
        <PosSlot label="CB" player={byPos.CB?.[1]} />
      </div>

      <div style={{ borderTop: "2px dashed #ffffff12", margin: "4px 0 20px" }} />

      <div style={{ textAlign: "center", marginBottom: 12 }}>
        <span className="osw" style={{ color: "#ffffff55", fontSize: 11, letterSpacing: 3, textTransform: "uppercase" }}>Special Teams</span>
      </div>

      <div style={{ display: "flex", justifyContent: "center", gap: 24 }}>
        <PosSlot label="K" player={byPos.K?.[0]} />
        <PosSlot label="P" player={byPos.P?.[0]} />
      </div>
    </div>
  );
}

function PosSlot({ label, player, compact, highlight }) {
  const ovrColor = !player?.ovr ? C.faint : player.ovr >= 85 ? C.green : player.ovr >= 70 ? C.gold : C.red;
  const shortName = player ? (player.name.length > 10 ? player.name.split(" ").pop() : player.name) : null;
  return (
    <div
      style={{
        background: highlight ? "#00000066" : "#00000044",
        border: `1px solid ${player ? "#ffffff18" : "#ffffff0a"}`,
        borderRadius: 6,
        padding: compact ? "4px 6px" : "5px 10px",
        minWidth: compact ? 54 : 68,
        textAlign: "center",
      }}
    >
      <div className="osw" style={{ fontSize: 9, color: "#ffffff44", letterSpacing: 1 }}>{label}</div>
      {player ? (
        <div style={{ fontSize: compact ? 10 : 11, color: "#ffffffcc", marginTop: 1, whiteSpace: "nowrap" }}>
          {shortName}
          {player.ovr && <span style={{ color: ovrColor, marginLeft: 3, fontSize: 10, fontWeight: 600 }}>{player.ovr}</span>}
        </div>
      ) : (
        <div style={{ fontSize: 10, color: "#ffffff22", marginTop: 1 }}>--</div>
      )}
    </div>
  );
}

function DepthCard({ pos, players }) {
  return (
    <div style={{ background: C.panel, border: `1px solid ${C.border}`, borderRadius: 8, padding: "10px 12px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
        <span className="osw" style={{ fontSize: 18, fontWeight: 600, color: C.gold }}>{pos}</span>
        <span style={{ fontSize: 10, color: C.muted }}>{players.length} / {TARGETS[pos]}</span>
      </div>
      {players.length === 0 ? (
        <div style={{ fontSize: 11, color: C.faint, fontStyle: "italic" }}>No players</div>
      ) : (
        players.map((p, i) => (
          <div key={p.id} style={{ display: "flex", alignItems: "center", gap: 6, padding: "3px 0", borderTop: i > 0 ? `1px solid ${C.borderSoft}` : "none" }}>
            <span className="osw" style={{ fontSize: 10, color: i === 0 ? C.gold : C.faint, width: 16 }}>{i + 1}.</span>
            <span style={{ flex: 1, fontSize: i === 0 ? 13 : 12, fontWeight: i === 0 ? 600 : 400, color: i === 0 ? C.text : C.muted }}>
              {p.name}
            </span>
            <span className="osw" style={{ fontSize: 12, color: p.ovr ? (p.ovr >= 85 ? C.green : p.ovr >= 70 ? C.text : C.red) : C.faint }}>
              {p.ovr || "—"}
            </span>
            <span style={{ fontSize: 10, color: C.faint, width: 32, textAlign: "right" }}>{displayClass(p)}</span>
          </div>
        ))
      )}
    </div>
  );
}

function WeaknessAnalysis({ roster, recruits }) {
  if (roster.length === 0) {
    return <Empty text="Add players to your roster to see weakness analysis." />;
  }

  const analysis = POSITIONS.map((pos) => {
    const players = roster.filter((p) => p.pos === pos);
    const rated = players.filter((p) => p.ovr);
    const avgOvr = rated.length ? Math.round(rated.reduce((s, p) => s + p.ovr, 0) / rated.length) : null;
    const topOvr = rated.length ? Math.max(...rated.map((p) => p.ovr)) : null;
    const depth = players.length;
    const target = TARGETS[pos];
    const depthPct = target > 0 ? Math.min(1, depth / target) : 1;
    const seniors = players.filter((p) => p.cls === "SR" && !p.isRedshirting).length;
    const seniorPct = players.length ? seniors / players.length : 0;
    const redshirting = players.filter((p) => p.isRedshirting).length;
    const need = positionNeed(pos, roster, recruits);

    let score = 50;
    if (avgOvr) score += (avgOvr - 75) * 1.2;
    score += depthPct * 25;
    score -= seniorPct * 15;
    if (need > 0) score -= need * 5;
    score = Math.max(0, Math.min(100, score));

    const letter =
      score >= 90 ? "A+" : score >= 85 ? "A" : score >= 80 ? "A-" :
      score >= 75 ? "B+" : score >= 70 ? "B" : score >= 65 ? "B-" :
      score >= 58 ? "C+" : score >= 50 ? "C" : score >= 42 ? "C-" :
      score >= 35 ? "D+" : score >= 28 ? "D" : "F";

    const gradeColor =
      score >= 75 ? C.green : score >= 55 ? C.gold : C.red;

    return { pos, players, avgOvr, topOvr, depth, target, depthPct, seniors, seniorPct, redshirting, need, score, letter, gradeColor };
  });

  const weaknesses = [];
  analysis.forEach((a) => {
    if (a.depth > 0 && a.depthPct < 0.65) {
      weaknesses.push({ pos: a.pos, severity: "high", msg: `Only ${a.depth}/${a.target} scholarships filled` });
    }
    if (a.seniorPct >= 0.5 && a.depth >= 3) {
      weaknesses.push({ pos: a.pos, severity: "high", msg: `${a.seniors}/${a.depth} players are seniors — rebuild coming` });
    }
    if (a.avgOvr && a.avgOvr < 70) {
      weaknesses.push({ pos: a.pos, severity: "med", msg: `Low average talent (${a.avgOvr} OVR)` });
    }
    if (a.need >= 3) {
      weaknesses.push({ pos: a.pos, severity: "high", msg: `${a.need} scholarship gaps in the next 3 seasons` });
    } else if (a.need > 0 && !weaknesses.some((w) => w.pos === a.pos)) {
      weaknesses.push({ pos: a.pos, severity: "low", msg: `Needs ${a.need} more recruit${a.need > 1 ? "s" : ""}` });
    }
    if (a.depth === 0) {
      weaknesses.push({ pos: a.pos, severity: "high", msg: `No players at position` });
    }
  });

  weaknesses.sort((a, b) => {
    const sev = { high: 0, med: 1, low: 2 };
    return sev[a.severity] - sev[b.severity];
  });

  const classDist = { FR: 0, SO: 0, JR: 0, SR: 0 };
  roster.forEach((p) => (classDist[p.cls] = (classDist[p.cls] || 0) + 1));
  const totalPlayers = roster.length;
  const rsCount = roster.filter((p) => p.isRedshirting).length;

  const overallAvg = (() => {
    const rated = roster.filter((p) => p.ovr);
    return rated.length ? Math.round(rated.reduce((s, p) => s + p.ovr, 0) / rated.length) : null;
  })();

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))", gap: 10 }}>
        <MetricCard label="Overall Avg OVR" value={overallAvg || "—"} color={overallAvg ? (overallAvg >= 80 ? C.green : overallAvg >= 70 ? C.gold : C.red) : C.faint} />
        <MetricCard label="Total Scholarships" value={totalPlayers} color={C.text} />
        <MetricCard label="Redshirting" value={rsCount} color={rsCount > 0 ? C.red : C.faint} />
        <MetricCard label="Graduating (SR)" value={classDist.SR} color={classDist.SR > totalPlayers * 0.3 ? C.red : C.text} />
      </div>

      {weaknesses.length > 0 && (
        <div style={{ background: C.panel, border: `1px solid ${C.red}33`, borderRadius: 8, padding: 14 }}>
          <div className="osw" style={{ fontSize: 11, color: C.red, letterSpacing: 2, textTransform: "uppercase", marginBottom: 10 }}>
            Weaknesses & Risks
          </div>
          {weaknesses.map((w, i) => {
            const sevColor = w.severity === "high" ? C.red : w.severity === "med" ? C.gold : C.muted;
            return (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 5, fontSize: 13 }}>
                <span style={{ width: 6, height: 6, borderRadius: 3, background: sevColor, flexShrink: 0 }} />
                <span className="osw" style={{ color: C.gold, minWidth: 28 }}>{w.pos}</span>
                <span style={{ color: C.muted }}>{w.msg}</span>
              </div>
            );
          })}
        </div>
      )}

      {weaknesses.length === 0 && (
        <div style={{ background: C.panel, border: `1px solid ${C.green}33`, borderRadius: 8, padding: 14, textAlign: "center" }}>
          <span className="osw" style={{ color: C.green, fontSize: 13, letterSpacing: 1 }}>NO CRITICAL WEAKNESSES</span>
          <div style={{ fontSize: 12, color: C.muted, marginTop: 4 }}>Roster is well-balanced across all positions.</div>
        </div>
      )}

      <div className="osw" style={{ fontSize: 11, color: C.gold, letterSpacing: 2, textTransform: "uppercase", marginTop: 6 }}>
        Position Grades
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(130px, 1fr))", gap: 8 }}>
        {analysis.map((a) => (
          <div key={a.pos} style={{ background: C.panel, border: `1px solid ${C.border}`, borderRadius: 6, padding: "8px 10px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div>
              <span className="osw" style={{ fontSize: 15, fontWeight: 600, color: C.text }}>{a.pos}</span>
              <div style={{ fontSize: 10, color: C.muted }}>{a.depth}/{a.target} · {a.avgOvr ? `${a.avgOvr} avg` : "unrated"}</div>
            </div>
            <span className="osw" style={{ fontSize: 20, fontWeight: 700, color: a.gradeColor }}>{a.letter}</span>
          </div>
        ))}
      </div>

      <div className="osw" style={{ fontSize: 11, color: C.gold, letterSpacing: 2, textTransform: "uppercase", marginTop: 6 }}>
        Class Distribution
      </div>
      <div style={{ background: C.panel, border: `1px solid ${C.border}`, borderRadius: 8, padding: 14 }}>
        <div style={{ display: "flex", gap: 4, height: 28, borderRadius: 4, overflow: "hidden", marginBottom: 10 }}>
          {CLASSES.map((cls) => {
            const pct = totalPlayers ? (classDist[cls] / totalPlayers) * 100 : 25;
            const colors = { FR: "#4A9EFF", SO: C.green, JR: C.gold, SR: C.red };
            return pct > 0 ? (
              <div key={cls} style={{ width: `${pct}%`, background: colors[cls] + "44", display: "flex", alignItems: "center", justifyContent: "center", transition: "width .3s" }}>
                <span className="osw" style={{ fontSize: 10, color: colors[cls], letterSpacing: 0.5 }}>{cls}</span>
              </div>
            ) : null;
          })}
        </div>
        <div style={{ display: "flex", justifyContent: "space-around" }}>
          {CLASSES.map((cls) => {
            const colors = { FR: "#4A9EFF", SO: C.green, JR: C.gold, SR: C.red };
            return (
              <div key={cls} style={{ textAlign: "center" }}>
                <div className="osw" style={{ fontSize: 22, fontWeight: 600, color: colors[cls] }}>{classDist[cls]}</div>
                <div style={{ fontSize: 10, color: C.muted, letterSpacing: 0.5 }}>{cls}</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function MetricCard({ label, value, color }) {
  return (
    <div style={{ background: C.panel, border: `1px solid ${C.border}`, borderRadius: 8, padding: "10px 12px", textAlign: "center" }}>
      <div className="osw" style={{ fontSize: 26, fontWeight: 600, color, lineHeight: 1 }}>{value}</div>
      <div style={{ fontSize: 10, color: C.muted, marginTop: 4, letterSpacing: 0.5, textTransform: "uppercase" }}>{label}</div>
    </div>
  );
}

function Panel({ title, children }) {
  return (
    <div style={{ background: C.panel, border: `1px solid ${C.border}`, borderRadius: 8, padding: 14 }}>
      <div className="osw" style={{ fontSize: 11, color: C.muted, letterSpacing: 1.5, textTransform: "uppercase", marginBottom: 10 }}>
        {title}
      </div>
      {children}
    </div>
  );
}

function SectionLabel({ children }) {
  return (
    <div className="osw" style={{ fontSize: 12, color: C.gold, letterSpacing: 2, textTransform: "uppercase", margin: "26px 0 12px", borderLeft: `3px solid ${C.gold}`, paddingLeft: 10 }}>
      {children}
    </div>
  );
}

function Empty({ text }) {
  return (
    <div style={{ background: C.panel, border: `1px dashed ${C.border}`, borderRadius: 8, padding: 28, textAlign: "center", color: C.muted, fontSize: 13 }}>
      {text}
    </div>
  );
}

const addBtnStyle = {
  background: C.gold,
  color: "#1A1205",
  border: "none",
  padding: "8px 18px",
  borderRadius: 6,
  fontWeight: 600,
  fontSize: 14,
  cursor: "pointer",
  fontFamily: "Inter, sans-serif",
};

const delBtnStyle = {
  background: "transparent",
  border: `1px solid ${C.border}`,
  color: C.faint,
  width: 26,
  height: 26,
  borderRadius: 6,
  cursor: "pointer",
  fontSize: 12,
  lineHeight: 1,
};
