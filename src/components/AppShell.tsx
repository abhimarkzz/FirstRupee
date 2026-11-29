"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type {
  ECellCohortRow,
  MentorWorkspaceContext,
  SpendLogEntry,
  VentureInput,
} from "@/types/contracts";
import { VENTURE_PRESETS } from "@/data/benchmarks-2026";
import { isDigitalOrServiceModel, runSimulation } from "@/engine/simulator";
import { computeDrift, generateFirstSaleRoadmap } from "@/engine/drift";
import {
  runFirst100OrdersRuin,
  solveMinimumViablePrice,
} from "@/engine/risk-pricing";
import { createClient } from "@/lib/supabase/client";
import {
  KEY_CUSTOM_VENTURES,
  KEY_MILESTONES,
  KEY_MILESTONE_PROOFS,
  KEY_SPEND_LOG,
  clearLocalStorage,
  createCloudVenture,
  deleteCloudVenture,
  insertCloudSpendLogs,
  loadWorkspace,
  mergeUserAndProfile,
  resetCloudSpendLogs,
  saveMilestoneProof,
  signOutUser,
  syncCloudVenture,
  writeLocalStorage,
  type CohortSummary,
  type MilestoneProofRecord,
  type ProfileRowSummary,
  type UserProfileSummary,
} from "@/lib/persistence";
import { WorkbenchHeader, type TabId } from "./WorkbenchHeader";
import { SimulatorWorkbench } from "./SimulatorWorkbench";
import { RiskPricingLab } from "./RiskPricingLab";
import { BuyerLab } from "./BuyerLab";
import { FirstSaleRoute } from "./FirstSaleRoute";
import { ECellDashboard } from "./ECellDashboard";
import { MentorRail } from "./MentorRail";
import { currentDay, plannedMonthlySpend, seedLog, type VentureListItem } from "./route-helpers";

const DEMO_PRESET_ID = "campus_apparel_d2c";
const DEMO = VENTURE_PRESETS.find((p) => p.id === DEMO_PRESET_ID) ?? VENTURE_PRESETS[0];

interface AppShellProps {
  initialUser?: UserProfileSummary | null;
  initialProfile?: ProfileRowSummary | null;
}

export function AppShell({ initialUser = null, initialProfile = null }: AppShellProps) {
  const router = useRouter();
  const [presetId, setPresetId] = useState(DEMO.id);
  const [input, setInput] = useState<VentureInput>(DEMO.input);
  const [customVentures, setCustomVentures] = useState<VentureListItem[]>([]);
  const [tab, setTab] = useState<TabId>("simulator");
  const [proofs, setProofs] = useState<Record<string, MilestoneProofRecord>>({});
  const [log, setLog] = useState<SpendLogEntry[]>(() => seedLog(DEMO.input));
  const [demoMode, setDemoMode] = useState(false);

  const [user, setUser] = useState<UserProfileSummary | null>(() =>
    initialUser ? mergeUserAndProfile(initialUser, initialProfile) : null
  );
  const [activeVentureId, setActiveVentureId] = useState<string | null>(null);
  const [cohort, setCohort] = useState<CohortSummary | null>(null);
  const [organizerVentures, setOrganizerVentures] = useState<ECellCohortRow[]>([]);

  const loaded = useRef(false);
  const nextId = useRef(1);

  useEffect(() => {
    let alive = true;
    const initialResult = runSimulation(DEMO.input, 0);
    const initialLogs = seedLog(DEMO.input);

    const hydrate = () =>
      loadWorkspace(DEMO.input, initialResult, initialLogs).then((ws) => {
        if (!alive) return;
        setUser(ws.user);
        setActiveVentureId(ws.activeVentureId);
        setCohort(ws.cohort);
        setOrganizerVentures(ws.organizerVentures);

        if (ws.customVentures.length > 0) {
          setCustomVentures(ws.customVentures);
        }
        if (ws.mode === "cloud" && ws.activeInput) {
          setInput(ws.activeInput);
          if (ws.activeVentureId) {
            setPresetId(ws.activeVentureId);
          }
        }
        if (Object.keys(ws.proofs).length > 0) {
          setProofs(ws.proofs);
        }
        if (ws.spendLogs && ws.spendLogs.length > 0) {
          setLog(ws.spendLogs);
        }
        loaded.current = true;
      });

    void hydrate();

    const supabase = createClient();
    const subscription = supabase?.auth.onAuthStateChange((event) => {
      if (!alive) return;
      if (event === "SIGNED_OUT") {
        setUser(null);
        setActiveVentureId(null);
        setCohort(null);
        setOrganizerVentures([]);
        return;
      }
      if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED" || event === "USER_UPDATED") {
        void hydrate();
      }
    }).data.subscription;

    return () => {
      alive = false;
      subscription?.unsubscribe();
    };
  }, []);

  const doneIds = useMemo(
    () =>
      Object.entries(proofs)
        .filter(([, p]) => p.completed)
        .map(([id]) => id),
    [proofs]
  );

  useEffect(() => {
    if (!loaded.current || user) return;
    writeLocalStorage(KEY_MILESTONES, doneIds);
    writeLocalStorage(KEY_MILESTONE_PROOFS, proofs);
  }, [doneIds, proofs, user]);

  useEffect(() => {
    if (!loaded.current || user) return;
    writeLocalStorage(KEY_SPEND_LOG, log);
  }, [log, user]);

  useEffect(() => {
    if (!loaded.current || user) return;
    writeLocalStorage(KEY_CUSTOM_VENTURES, customVentures);
  }, [customVentures, user]);

  const ventures: VentureListItem[] = useMemo(
    () => [
      ...VENTURE_PRESETS.map((p) => ({ ...p, isCustom: false })),
      ...customVentures,
    ],
    [customVentures]
  );

  const roadmap = useMemo(() => generateFirstSaleRoadmap(input), [input]);
  const completed = roadmap.filter((m) => Boolean(proofs[m.id]?.completed)).length;
  const result = useMemo(() => runSimulation(input, completed), [input, completed]);
  const milestones = roadmap.map((m) => ({
    ...m,
    completed: Boolean(proofs[m.id]?.completed),
  }));

  const firstSaleINR = useMemo(
    () =>
      log
        .filter((l) => l.type === "revenue")
        .reduce((s, l) => s + l.amountINR, 0),
    [log]
  );

  const workspaceContext = useMemo<MentorWorkspaceContext>(() => {
    const day = currentDay(log);
    const drift = computeDrift(log, plannedMonthlySpend(input), day);
    const ruin = runFirst100OrdersRuin(input);
    const revPrice = solveMinimumViablePrice(input, 15);
    return {
      completedMilestones: completed,
      totalMilestones: roadmap.length,
      spentINR: drift.totalSpentINR,
      earnedINR: drift.totalEarnedINR,
      spendDriftPct: drift.driftPct,
      ruinProbPct: ruin.ruinProbabilityPct,
      minViablePriceINR: revPrice.minViablePriceINR ?? undefined,
      savedVentureNames: customVentures.map((v) => v.label).slice(0, 12),
    };
  }, [log, input, completed, roadmap.length, customVentures]);

  useEffect(() => {
    if (!loaded.current || !user || !activeVentureId) return;
    const timer = setTimeout(() => {
      void syncCloudVenture({
        ventureId: activeVentureId,
        input,
        result,
        completedCount: completed,
        firstSaleINR,
      });
    }, 650);
    return () => clearTimeout(timer);
  }, [user, activeVentureId, input, result, completed, firstSaleINR]);

  function choosePreset(id: string) {
    const p = ventures.find((x) => x.id === id);
    if (!p) return;
    setPresetId(id);
    setInput({ ...p.input });
    if (user && p.isCustom) {
      setActiveVentureId(p.id);
    }
  }

  function updateInput(patch: Partial<VentureInput>) {
    setInput((prev) => {
      const updated = { ...prev, ...patch };
      setCustomVentures((list) =>
        list.map((v) =>
          v.id === presetId ? { ...v, label: updated.name, input: updated } : v
        )
      );
      return updated;
    });
  }

  function createCustomVenture(newInput: VentureInput) {
    const localId = `custom-${Date.now()}-${nextId.current++}`;
    const item: VentureListItem = {
      id: localId,
      label: newInput.name,
      tagline: `₹${newInput.sellingPriceINR} · ${newInput.channel} · ₹${newInput.startingCapitalINR.toLocaleString("en-IN")} capital`,
      input: newInput,
      isCustom: true,
    };
    setCustomVentures((list) => [...list, item]);
    setPresetId(localId);
    setInput(newInput);

    if (user) {
      const newSim = runSimulation(newInput, 0);
      void createCloudVenture({
        input: newInput,
        result: newSim,
        cohortId: cohort?.id ?? null,
      }).then((cloudId) => {
        if (!cloudId) return;
        setCustomVentures((list) =>
          list.map((v) => (v.id === localId ? { ...v, id: cloudId } : v))
        );
        setPresetId(cloudId);
        setActiveVentureId(cloudId);
      });
    }
  }

  function renameCustomVenture(id: string, newName: string) {
    setCustomVentures((list) =>
      list.map((v) =>
        v.id === id ? { ...v, label: newName, input: { ...v.input, name: newName } } : v
      )
    );
    if (presetId === id) {
      setInput((prev) => ({ ...prev, name: newName }));
    }
  }

  function deleteCustomVenture(id: string) {
    setCustomVentures((list) => list.filter((v) => v.id !== id));
    if (user) {
      void deleteCloudVenture(id);
    }
    if (presetId === id) {
      setPresetId(DEMO.id);
      setInput({ ...DEMO.input });
    }
  }

  function toggleMilestone(id: string) {
    setProofs((prev) => {
      const cur = prev[id] ?? { completed: false };
      const nextCompleted = !cur.completed;
      const updated = { ...cur, completed: nextCompleted };
      if (user) {
        void saveMilestoneProof({
          ventureId: activeVentureId,
          milestoneId: id,
          completed: nextCompleted,
          proofUrl: updated.proofUrl,
          proofNote: updated.proofNote,
        });
      }
      return { ...prev, [id]: updated };
    });
  }

  function handleSaveProof(milestoneId: string, patch: Partial<MilestoneProofRecord>) {
    setProofs((prev) => {
      const cur = prev[milestoneId] ?? { completed: false };
      const updated = { ...cur, ...patch };
      if (user) {
        void saveMilestoneProof({
          ventureId: activeVentureId,
          milestoneId,
          completed: updated.completed,
          proofUrl: updated.proofUrl,
          proofNote: updated.proofNote,
        });
      }
      return { ...prev, [milestoneId]: updated };
    });
  }

  function resetAll() {
    clearLocalStorage();
    setPresetId(DEMO.id);
    setInput({ ...DEMO.input });
    setProofs({});
    const seeded = seedLog(DEMO.input);
    setLog(seeded);
    if (user && activeVentureId) {
      void resetCloudSpendLogs(activeVentureId, seeded);
    }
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
    const tempId = `u${Date.now()}-${nextId.current++}`;
    setLog((l) => [...l, { ...e, id: tempId }]);
    if (user && activeVentureId) {
      void insertCloudSpendLogs(activeVentureId, [e]);
    }
  }

  function importEntries(entries: Omit<SpendLogEntry, "id">[]) {
    setLog((l) => [
      ...l,
      ...entries.map((e) => ({ ...e, id: `csv-${Date.now()}-${nextId.current++}` })),
    ]);
    if (user && activeVentureId) {
      void insertCloudSpendLogs(activeVentureId, entries);
    }
  }

  function simulateOverspend() {
    const day = Math.min(30, currentDay(log) + 1);
    const amount = Math.max(500, Math.round((plannedMonthlySpend(input) * 0.35) / 100) * 100);
    addEntry({ day, category: "Ads", amountINR: amount, type: "spend", note: "Simulated ad overspend" });
  }

  function handleResetLog() {
    const seeded = seedLog(input);
    setLog(seeded);
    if (user && activeVentureId) {
      void resetCloudSpendLogs(activeVentureId, seeded);
    }
  }

  async function handleSignOut() {
    await signOutUser();
    setUser(null);
    setActiveVentureId(null);
    setCohort(null);
    setOrganizerVentures([]);
    router.refresh();
  }

  return (
    <div className="min-h-screen">
      <WorkbenchHeader
        tab={tab}
        onTab={setTab}
        ventures={ventures}
        presetId={presetId}
        onPreset={choosePreset}
        input={input}
        result={result}
        readiness={result.readiness}
        demoMode={demoMode}
        onToggleDemo={toggleDemo}
        onReset={resetAll}
        user={user}
        onSignOut={() => void handleSignOut()}
      />
      <div className="mx-auto w-full max-w-[1440px] px-4 pt-6 pb-24 sm:px-6">
        <main id="panel" role="tabpanel" aria-labelledby={`tab-${tab}`} className="min-h-[70vh] w-full min-w-0">
          {tab === "simulator" && (
            <SimulatorWorkbench
              input={input}
              result={result}
              ventures={ventures}
              presetId={presetId}
              onPreset={choosePreset}
              onChange={updateInput}
              onCreateVenture={createCustomVenture}
              onRenameVenture={renameCustomVenture}
              onDeleteVenture={deleteCustomVenture}
            />
          )}
          {tab === "risk" && (
            <RiskPricingLab
              input={input}
              result={result}
              completedMilestones={completed}
              onApplyPatch={updateInput}
            />
          )}
          {tab === "buyer" && (
            <BuyerLab
              input={input}
              result={result}
              onGoToRoute={() => setTab("route")}
            />
          )}
          {tab === "route" && (
            <FirstSaleRoute
              input={input}
              ventureId={activeVentureId}
              milestones={milestones}
              proofs={proofs}
              onToggle={toggleMilestone}
              onSaveProof={handleSaveProof}
              log={log}
              onAdd={addEntry}
              onImport={importEntries}
              onSimulateOverspend={simulateOverspend}
              onResetLog={handleResetLog}
              readinessScore={result.readiness.totalScore}
            />
          )}
          {tab === "cohort" && (
            <ECellDashboard
              readiness={result.readiness}
              user={user}
              cohort={cohort}
              organizerVentures={organizerVentures}
              onCohortJoined={(c) => setCohort(c)}
            />
          )}
        </main>
        <MentorRail
          input={input}
          result={result}
          user={user}
          workspaceContext={workspaceContext}
          onUpdateInput={updateInput}
          onSwitchTab={setTab}
          onApplyPreOrder={() =>
            updateInput({
              channel: isDigitalOrServiceModel(input.model)
                ? input.channel
                : "direct_upi",
              codSharePct: 0,
              marketingSpendMonthlyINR: Math.min(input.marketingSpendMonthlyINR, 5000),
            })
          }
        />
      </div>
    </div>
  );
}
