"use client";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type MouseEvent } from "react";
import { count, dueCount, streakLength, studyNext, useStore } from "@/lib/decks/store";
import { startSync, useSyncStatus } from "@/lib/sync/client";
import { Calendar } from "../calendar/Calendar";
import { AddLesson } from "../decks/AddLesson";
import { DeckDetail } from "../decks/DeckDetail";
import { DeckList } from "../decks/DeckList";
import { SettingsScreen } from "../settings/SettingsScreen";
import { SignOutDialog } from "../settings/SignOutDialog";
import { Buddy, Icon } from "../shared/icons";
import { StreakDialog } from "../streak/StreakDialog";
import { StreakPanel } from "../streak/StreakPanel";
import { Quiz } from "../study/Quiz";
import { Results } from "../study/Results";
import { TimerAlert, TimerButton } from "../timer/TimerParts";
import { TimerDialog } from "../timer/TimerDialog";
import { Notifications, unreadNotices } from "./Notifications";
import "./styles/shell.css";

/** What a message at the bottom can offer, such as bringing back a deleted event. */
export type Say = (text: string, undo?: () => void) => void;

const onHash = (run: () => void) => { addEventListener("hashchange", run); return () => removeEventListener("hashchange", run); };

export function AppShell({ hasPasscode, hasServerKey }: { hasPasscode: boolean; hasServerKey: boolean }) {
  const state = useStore();
  const sync = useSyncStatus();
  const hash = useSyncExternalStore(onHash, () => location.hash, () => "");
  const [, screen = "", id = "", mode = ""] = hash.split("/");
  const [streakOpen, setStreakOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [timerOpen, setTimerOpen] = useState(false);
  const [noticesOpen, setNoticesOpen] = useState(false);
  const opener = useRef<HTMLElement>(null);
  const openNotices = (e: MouseEvent<HTMLElement>) => { opener.current = e.currentTarget; setNoticesOpen(!noticesOpen); };
  /* Escape puts the focus back. A click leaves it, so Enter still works in a quiz. */
  const closeNotices = useCallback((refocus = false) => { setNoticesOpen(false); if (refocus) opener.current?.focus(); }, []);
  const [message, showMessage] = useState<{ text: string; undo?: () => void }>();
  const setMessage = useCallback<Say>((text, undo) => showMessage({ text, undo }), []);
  const { dark, font } = state?.settings ?? {};

  useEffect(() => {
    if (!font) return;
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    document.documentElement.dataset.font = font;
  }, [dark, font]);
  useEffect(() => startSync(), []);
  useEffect(() => { scrollTo(0, 0); }, [hash]);
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => showMessage(undefined), message.undo ? 10_000 : 5000);
    return () => clearTimeout(timer);
  }, [message]);

  if (!state) return null;

  const deck = state.decks.find((d) => d.id === id);
  const next = studyNext(state);
  const study = next ? `#/study/${next.id}` : "#/add";
  const onDecks = !["settings", "add", "calendar"].includes(screen);
  const streak = streakLength(state);
  const due = state.decks.reduce((n, d) => n + dueCount(d), 0);
  const unread = state.settings.quiet ? 0 : unreadNotices(state).length;
  const bell = state.settings.quiet ? "quiet" : "bell";
  const flame = <span className={state.streakDays.includes(state.today) ? "lit" : ""}><Icon name="flame" size={28} /></span>;
  const logo = <a href="#/" className="logo"><Buddy mood="adelyn" size={44} />Adelyn</a>;
  const here = (on: boolean) => (on ? "page" as const : undefined);
  const askSignOut = () => hasPasscode ? setSigningOut(true) : setMessage("There’s no passcode set here, so there’s nothing to sign out of.");

  return (
    <div className="shell">
      {/* Everything is in one labeled sidebar, in place of the top right buttons and the deck list (ark, 2026-12-18). */}
      <aside className="side glass">
        {logo}
        <nav aria-label="Main">
          <a className="nav" href="#/" aria-current={here(onDecks)}><Icon name="decks" size={28} /><span>My Decks</span></a>
          <a className="nav" href={study}><Icon name="study" size={28} /><span>Study</span>{due > 0 && <b aria-label={`${due} to study`}>{due}</b>}</a>
          <a className="nav" href="#/add" aria-current={here(screen === "add")}><Icon name="add" size={28} /><span>Add Lesson</span></a>
          <a className="nav" href="#/calendar" aria-current={here(screen === "calendar")}><Icon name="calendar" size={28} /><span>Calendar</span></a>
          <TimerButton onClick={() => setTimerOpen(true)} />
          <button className="nav" aria-haspopup="dialog" onClick={() => setStreakOpen(true)}>{flame}<span>Streak</span>{streak > 0 && <b>{count(streak, "day")}</b>}</button>
          <button className="nav" aria-expanded={noticesOpen} onClick={openNotices}><Icon name={bell} size={28} /><span>Reminders</span>{unread > 0 && <b aria-label={`${unread} unread`}>{unread}</b>}</button>
          <a className="nav last" href="#/settings" aria-current={here(screen === "settings")}><Icon name="settings" size={28} /><span>Settings</span></a>
          <button className="nav" onClick={askSignOut}><Icon name="out" size={28} /><span>Sign Out</span></button>
        </nav>
      </aside>

      <div className={`stage ${["study", "results", "settings", "add"].includes(screen) ? "focused" : screen === "calendar" ? "whole" : ""}`}>
        <header className="top">
          {logo}
          <TimerButton chip onClick={() => setTimerOpen(true)} />
          <button className="chip glass" aria-expanded={noticesOpen} aria-label={`Reminders, ${unread} unread`} onClick={openNotices}><Icon name={bell} size={26} />{unread > 0 && <span className="unread" />}</button>
        </header>
        <div className="content">
          <main key={hash} className="enter">
            {screen === "add" ? <AddLesson hasServerKey={hasServerKey} from={deck?.lesson ? deck : undefined} onMessage={setMessage} />
              : screen === "settings" ? <SettingsScreen state={state} hasServerKey={hasServerKey} onMessage={setMessage} onSignOut={askSignOut} />
              : screen === "calendar" ? <Calendar state={state} open={id} onMessage={setMessage} />
              : screen === "study" && deck ? <Quiz deck={deck} all={mode === "all"} />
              : screen === "results" && deck ? <Results deck={deck} name={state.profile.name} />
              : screen === "deck" && deck ? <DeckDetail deck={deck} />
              : <DeckList decks={state.decks} checking={sync === "checking"} />}
          </main>
          {screen !== "calendar" && <StreakPanel state={state} />}
        </div>
      </div>

      <nav className="tabs" aria-label="Main">
        <a href="#/" aria-current={here(onDecks)}><Icon name="decks" size={28} />Decks</a>
        <a href={study}><Icon name="study" size={28} />Study</a>
        <a href="#/calendar" aria-current={here(screen === "calendar")}><Icon name="calendar" size={28} />Calendar</a>
        <button aria-haspopup="dialog" onClick={() => setStreakOpen(true)}>{flame}Streak</button>
        <a href="#/settings" aria-current={here(screen === "settings")}><Icon name="settings" size={28} />Settings</a>
      </nav>
      {streakOpen && <StreakDialog state={state} study={study} onClose={() => setStreakOpen(false)} />}
      {/* In a quiz the focus doesn't stay on the timer's button, so Enter and the number keys still answer. */}
      {timerOpen && <TimerDialog state={state} onClose={() => { setTimerOpen(false); if (screen === "study" && document.activeElement instanceof HTMLElement) document.activeElement.blur(); }} />}
      <TimerAlert hidden={timerOpen} />
      {noticesOpen && <Notifications state={state} onClose={closeNotices} />}
      {signingOut && <SignOutDialog onClose={() => setSigningOut(false)} onMessage={setMessage} />}
      <div className="toast-area" role="status">{message && <p className="toast">{message.text}{message.undo && <button onClick={() => { showMessage(undefined); message.undo?.(); }}>Undo</button>}</p>}</div>
    </div>
  );
}
