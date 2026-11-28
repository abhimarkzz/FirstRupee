"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { SpendLogEntry, VentureInput } from "@/types/contracts";
import { VENTURE_PRESETS } from "@/data/benchmarks-2026";
import { runSimulation } from "@/engine/simulator";
import { generateFirstSaleRoadmap } from "@/engine/drift";
import { WorkbenchHeader, type TabId } from "./WorkbenchHeader";
import { SimulatorWorkbench } from "./SimulatorWorkbench";
import { FirstSaleRoute } from "./FirstSaleRoute";
import { ECellDashboard } from "./ECellDashboard";
import { MentorRail } from "./MentorRail";
import { currentDay, plannedMonthlySpend, seedLog } from "./route-helpers";

const KEY_MS = "pehlarupee.milestones.v2";
const KEY_LOG = "pehlarupee.log.v2";
const DEMO_PRESET_ID = "campus_apparel_d2c";

function read<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}
function write(key: string, v: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(v));
  } catch {
    /* storage unavailable */
  }
}
function clearStore() {
  try {
    window.localStorage.removeItem(KEY_MS);
    window.localStorage.removeItem(KEY_LOG);
  } catch {
    /* storage unavailable */
  }
}

const DEMO = VENTURE_PRESETS.find((p) => p.id === DEMO_PRESET_ID) ?? VENTURE_PRESETS[0];

export function AppShell() {
  const [presetId, setPresetId] = useState(DEMO.id);
  const [input, setInput] = useState<VentureInput>(DEMO.input);
  const [tab, setTab] = useState<TabId>("simulator");
  const [doneIds, setDoneIds] = useState<string[]>([]);
  const [log, setLog] = useState<SpendLogEntry[]>(() => seedLog(DEMO.input));
  const [demoMode, setDemoMode] = useState(false);
  const loaded = useRef(false);
  const nextId = useRef(1);

  useEffect(() => {
    const ms = read<string[]>(KEY_MS);
    const lg = read<SpendLogEntry[]>(KEY_LOG);
    queueMicrotask(() => {
      if (ms) setDoneIds(ms);
      if (lg) setLog(lg);
      loaded.current = true;
    });
  }, []);
  useEffect(() => {
    if (loaded.current) write(KEY_MS, doneIds);
  }, [doneIds]);
  useEffect(() => {
    if (loaded.current) write(KEY_LOG, log);
  }, [log]);

  const roadmap = useMemo(() => generateFirstSaleRoadmap(input), [input]);
  const completed = roadmap.filter((m) => doneIds.includes(m.id)).length;
  const result = useMemo(() => runSimulation(input, completed), [input, completed]);
  const milestones = roadmap.map((m) => ({ ...m, completed: doneIds.includes(m.id) }));

  function choosePreset(id: string) {
    const p = VENTURE_PRESETS.find((x) => x.id === id);
    if (!p) return;
    setPresetId(id);
    setInput({ ...p.input });
  }

  function resetAll() {
    clearStore();
    setPresetId(DEMO.id);
    setInput({ ...DEMO.input });
    setDoneIds([]);
    setLog(seedLog(DEMO.input));
    setTab("simulator");
  }

  function toggleDemo() {
    if (demoMode) {
      setDemoMode(false);
      return;
    }
    resetAll();
    setDemoMode(true);
  }

  function addEntry(e: Omit<SpendLogEntry, "id">) {
    setLog((l) => [...l, { ...e, id: `u${Date.now()}-${nextId.current++}` }]);
  }

  function simulateOverspend() {
    const day = Math.min(30, currentDay(log) + 1);
    const amount = Math.max(500, Math.round((plannedMonthlySpend(input) * 0.35) / 100) * 100);
    addEntry({ day, category: "Ads", amountINR: amount, type: "spend", note: "Simulated ad overspend" });
  }

  return (
    <div className="min-h-screen">
      <WorkbenchHeader
        tab={tab}
        onTab={setTab}
        presetId={presetId}
        onPreset={choosePreset}
        readiness={result.readiness}
        demoMode={demoMode}
        onToggleDemo={toggleDemo}
        onReset={resetAll}
      />
      <div className="mx-auto flex w-full max-w-[1440px] flex-col items-start gap-5 px-4 py-5 sm:px-6 xl:flex-row">
        <main id="panel" role="tabpanel" aria-labelledby={`tab-${tab}`} className="min-h-[70vh] w-full min-w-0 flex-1">
          {tab === "simulator" && (
            <SimulatorWorkbench
              input={input}
              result={result}
              presetId={presetId}
              onPreset={choosePreset}
              onChange={(patch) => setInput((prev) => ({ ...prev, ...patch }))}
            />
          )}
          {tab === "route" && (
            <FirstSaleRoute
              input={input}
              milestones={milestones}
              onToggle={(id) => setDoneIds((d) => (d.includes(id) ? d.filter((x) => x !== id) : [...d, id]))}
              log={log}
              onAdd={addEntry}
              onSimulateOverspend={simulateOverspend}
              onResetLog={() => setLog(seedLog(input))}
              readinessScore={result.readiness.totalScore}
            />
          )}
          {tab === "cohort" && <ECellDashboard readiness={result.readiness} />}
        </main>
        <MentorRail input={input} result={result} />
      </div>
    </div>
  );
}
