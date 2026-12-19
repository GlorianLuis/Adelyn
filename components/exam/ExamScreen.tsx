"use client";
import type { State } from "@/lib/decks/store";
import { useExam } from "@/lib/exam/store";
import { Icon } from "../shared/icons";
import { ExamResults } from "./ExamResults";
import { ExamRun } from "./ExamRun";
import { ExamSetup } from "./ExamSetup";

/** The mock exam, wherever it is now: choosing, taking it, or the score. */
export function ExamScreen({ state }: { state: State }) {
  const exam = useExam();
  return !exam ? <ExamSetup state={state} /> : exam.done ? <ExamResults exam={exam} state={state} /> : <ExamRun exam={exam} />;
}

/** Opens it. One that was left running says so, because its clock doesn't wait. */
export function ExamLink({ here, side = false }: { here?: boolean; side?: boolean }) {
  const exam = useExam(), running = !!exam && !exam.done;
  return <a className={side ? "nav" : undefined} href="#/exam" aria-current={here ? "page" : undefined}><Icon name="exam" size={side ? 28 : 26} /><span>Mock Exam</span>{running && <b>Open</b>}</a>;
}
