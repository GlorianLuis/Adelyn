"use client";
import { useState } from "react";
import { count, setProfile, setSetting, type FontSize, type State } from "@/lib/decks/store";
import { useSyncStatus, type SyncStatus } from "@/lib/sync/client";
import { useKey } from "@/lib/settings/key";
import { ROUNDS } from "../decks/RoundChoice";
import { KeyDialog } from "./KeyDialog";
import { BackupDialog } from "./BackupDialog";
import { Dialog } from "../shared/Dialog";
import { Icon, type IconName } from "../shared/icons";
import { Select } from "../shared/Select";
import "./styles/settings.css";

type Row = { icon: IconName; label: string; note?: string };
type Key = "sounds" | "haptics" | "dark" | "quiet" | "reminders";
const goals = [5, 10, 20].map((n) => ({ value: String(n), label: `${n} questions` }));
const fonts: [FontSize, string][] = [["default", "Default"], ["large", "Large"], ["larger", "Larger"]];

function Switch({ icon, label, note, on, onChange }: Row & { on: boolean; onChange: (on: boolean) => void }) {
  return (
    <label className="setting"><Icon name={icon} size={28} />
      <span>{label}{note && <small>{note}</small>}</span>
      <input type="checkbox" role="switch" className="switch" checked={on} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}
function Opens({ icon, label, note, onClick }: Row & { onClick: () => void }) {
  return <button className="setting" onClick={onClick}><Icon name={icon} size={28} /><span>{label}{note && <small>{note}</small>}</span><Icon name="next" /></button>;
}

const savedWhere: Record<SyncStatus, string> = {
  checking: "Checking your other devices.",
  synced: "Saved online and shared with every device you sign in on.",
  off: "Saved in this browser only. Clearing its data removes them.",
  waiting: "Saved here. They’ll sync when the connection is back.",
  "signed-out": "Saved here. Sign in again to sync them.",
};

type Props = { state: State; hasServerKey: boolean; onMessage: (message: string) => void; onSignOut: () => void };
export function SettingsScreen({ state, hasServerKey, onMessage, onSignOut }: Props) {
  const { settings, profile } = state;
  const sync = useSyncStatus(), key = useKey();
  const [open, setOpen] = useState<"font" | "round" | "account" | "backup" | "key">();
  const close = () => setOpen(undefined);
  const toggle = (key: Key, icon: IconName, label: string, note?: string) =>
    <Switch icon={icon} label={label} note={note} on={settings[key]} onChange={(on) => setSetting({ [key]: on })} />;

  return <>
    <h1>Settings</h1>
    <div className="settings glass">
      <h2>Sound and Look</h2>
      {toggle("sounds", "sound", "Sounds")}
      {toggle("haptics", "haptics", "Haptics", "Works on Android phones")}
      {toggle("dark", "moon", "Dark mode")}
      <Opens icon="font" label="Font size" note={fonts.find(([id]) => id === settings.font)?.[1]} onClick={() => setOpen("font")} />
      <h2>Reminders</h2>
      {toggle("reminders", "bell", "Study reminders", "Shown inside the app")}
      {toggle("quiet", "quiet", "Do not disturb", "Mutes sounds, haptics and reminders")}
      <h2>Yours</h2>
      <Opens icon="account" label="Account" note={profile.name} onClick={() => setOpen("account")} />
      <Opens icon="decks" label="Questions per round" note={ROUNDS.find((r) => r.value === settings.round)?.label} onClick={() => setOpen("round")} />
      <Opens icon="key" label="Gemini key" note={key ? "Saved on this device" : hasServerKey ? "Already set up" : "Not added yet"} onClick={() => setOpen("key")} />
      <Opens icon="backup" label="Backup" note="Download or restore your decks" onClick={() => setOpen("backup")} />
      <Opens icon="out" label="Sign out" onClick={onSignOut} />
    </div>

    {open === "font" && (
      <Dialog title="Font size" kind="sheet" onClose={close}>
        <fieldset className="fonts">{fonts.map(([id, label]) => (
          <label key={id}><input type="radio" name="font" checked={settings.font === id} onChange={() => setSetting({ font: id })} />{label}</label>
        ))}</fieldset>
        <div className="dialog-actions"><button className="primary" onClick={close}>Done</button></div>
      </Dialog>
    )}
    {open === "round" && (
      <Dialog title="Questions per round" kind="sheet" onClose={close}>
        <p className="muted">Your decks keep every question. This is how many come up at a time.</p>
        <fieldset className="fonts">{ROUNDS.map((r) => (
          <label key={r.value}><input type="radio" name="round" checked={settings.round === r.value} onChange={() => setSetting({ round: r.value })} />{r.label}</label>
        ))}</fieldset>
        <div className="dialog-actions"><button className="primary" onClick={close}>Done</button></div>
      </Dialog>
    )}
    {open === "account" && (
      <Dialog title="Account" kind="sheet" onClose={close}>
        <label className="field" htmlFor="name">Name</label>
        <input id="name" type="text" maxLength={24} defaultValue={profile.name} onChange={(e) => setProfile({ name: e.target.value.trim() || "Adelyn" })} />
        <Select label="Daily goal" options={goals} value={String(profile.goal)} onChange={(goal) => setProfile({ goal: Number(goal) })} />
        <p className="muted small">{count(state.decks.length, "deck")}. {savedWhere[sync]}</p>
        <div className="dialog-actions"><button className="primary" onClick={close}>Done</button></div>
      </Dialog>
    )}
    {open === "key" && <KeyDialog onClose={close} onSaved={() => { close(); onMessage("Your Gemini key works and is saved."); }} />}
    {open === "backup" && <BackupDialog state={state} onClose={close} />}
  </>;
}
