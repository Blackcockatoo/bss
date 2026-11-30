"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";

const SIGILS = ["●", "▲", "■", "◆", "✦", "＋", "⬡"];
const SIGIL_NAMES = ["Circle", "Triangle", "Square", "Diamond", "Star", "Cross", "Hexagon"];

function makePattern(length: number) {
  return Array.from({ length }, () => Math.floor(Math.random() * SIGILS.length));
}

export function SigilPatternGame({ onWin }: { onWin: (score: number) => void }) {
  const [pattern, setPattern] = useState(() => makePattern(3));
  const [stage, setStage] = useState<"watch" | "copy" | "retry" | "next">("watch");
  const [progress, setProgress] = useState(0);
  const actionRef = useRef<HTMLButtonElement>(null);
  const firstShapeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    (stage === "copy" ? firstShapeRef : actionRef).current?.focus({ preventScroll: true });
  }, [stage]);
  const cleared = pattern.length - 2;

  const press = (sigil: number) => {
    if (stage !== "copy") return;
    if (sigil !== pattern[progress]) {
      setStage("retry");
      return;
    }
    setProgress(progress + 1);
    if (progress + 1 === pattern.length) {
      if (cleared === 3) onWin(10);
      setStage("next");
    }
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-cyan-200">Pattern {cleared} / 3</p>
      <p role="status" className="text-base text-slate-200">
        {stage === "watch" && "Look at the shapes in order. Tap Ready when you’ve got them."}
        {stage === "copy" && `Copy the pattern. ${progress} of ${pattern.length} shapes matched.`}
        {stage === "retry" && "Try that pattern again."}
        {stage === "next" && (cleared === 3 ? "All three patterns matched!" : "Pattern matched!")}
      </p>
      {stage === "watch" && (
        <ol aria-label="Pattern" className="flex gap-2" tabIndex={0}>
          {pattern.map((shape, index) => (
            <li key={index} aria-label={SIGIL_NAMES[shape]}
              className="grid size-11 place-items-center rounded-lg border border-violet-500 bg-violet-950 text-2xl text-violet-200">
              <span aria-hidden>{SIGILS[shape]}</span>
            </li>
          ))}
        </ol>
      )}
      {stage === "copy" && (
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
          {SIGILS.map((sigil, index) => (
            <Button key={sigil} ref={index === 0 ? firstShapeRef : undefined} variant="outline" className="min-h-12 text-xl text-violet-200"
              aria-label={SIGIL_NAMES[index]} onClick={() => press(index)}>
              <span aria-hidden>{sigil}</span>
            </Button>
          ))}
        </div>
      )}
      {stage === "watch" ? (
        <Button ref={actionRef} onClick={() => { setProgress(0); setStage("copy"); }}>Ready</Button>
      ) : (
        <Button ref={actionRef} variant="outline" onClick={() => {
          if (stage === "next") setPattern(makePattern(cleared === 3 ? 3 : pattern.length + 1));
          setStage("watch");
        }}>
          {stage === "next" ? (cleared === 3 ? "Play again" : "Next pattern") : "Show pattern"}
        </Button>
      )}
    </div>
  );
}

const QUESTIONS = [
  { terms: [1, 1, 2, 3], answer: 5, answers: [4, 5, 6], explanation: "2 + 3 = 5" },
  { terms: [2, 3, 5, 8], answer: 13, answers: [13, 14, 15], explanation: "5 + 8 = 13" },
  { terms: [3, 4, 7, 11], answer: 18, answers: [16, 19, 18], explanation: "7 + 11 = 18" },
  { terms: [8, 13, 21], answer: 34, answers: [32, 34, 36], explanation: "13 + 21 = 34" },
  { terms: [2, 1, 3, 4], answer: 7, answers: [7, 8, 9], explanation: "3 + 4 = 7" },
] as const;

export function NumberQuizGame({ onWin }: { onWin: (score: number) => void }) {
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState<number | null>(null);
  const [hint, setHint] = useState(false);
  const [correct, setCorrect] = useState(0);
  const firstAnswerRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    (answer === null ? firstAnswerRef : nextRef).current?.focus({ preventScroll: true });
  }, [answer]);
  const question = QUESTIONS[index];
  const finished = answer !== null && index === QUESTIONS.length - 1;

  const choose = (value: number) => {
    if (answer !== null) return;
    setAnswer(value);
    const points = correct + Number(value === question.answer);
    setCorrect(points);
    if (index === QUESTIONS.length - 1 && points >= 3) onWin(points * 8);
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-cyan-200">Round {index + 1} / {QUESTIONS.length}</p>
      <h3 className="font-semibold">Which number comes next?</h3>
      <p className="flex flex-wrap gap-2 text-xl font-bold tabular-nums text-amber-100">
        {question.terms.map((term, i) => <span key={i} className="rounded bg-amber-950 px-3 py-2">{term}</span>)}
        <span aria-label="Missing number" className="rounded border border-dashed border-amber-500 px-3 py-2">?</span>
      </p>
      {answer === null ? (
        <>
          <div className="grid grid-cols-3 gap-2">
            {question.answers.map((value, position) => (
              <Button key={value} ref={position === 0 ? firstAnswerRef : undefined} variant="outline" className="min-h-12 text-base" onClick={() => choose(value)}>{value}</Button>
            ))}
          </div>
          <Button variant="ghost" aria-expanded={hint} onClick={() => setHint(!hint)}>
            {hint ? "Hide hint" : "Show hint"}
          </Button>
          {hint && <p role="status" className="text-sm text-slate-300">Add the last two numbers together.</p>}
        </>
      ) : (
        <>
          <p role="status" className="text-slate-200">
            {answer === question.answer ? "You got it!" : "Here’s how it works."} {question.explanation}.
            {finished && ` You got ${correct} of ${QUESTIONS.length} right.`}
          </p>
          <Button ref={nextRef} onClick={() => {
            setIndex(finished ? 0 : index + 1);
            if (finished) setCorrect(0);
            setAnswer(null);
            setHint(false);
          }}>
            {finished ? "Play again" : "Next question"}
          </Button>
        </>
      )}
    </div>
  );
}
