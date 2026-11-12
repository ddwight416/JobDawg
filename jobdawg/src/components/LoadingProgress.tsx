"use client";

import { useEffect, useRef, useState } from "react";

/** A progress bar for the gemini waits (curating jobs, reading a resume) */

// the server sends one answer at the end, so the bar is timed to how long a call usually takes:
// it eases toward 95% & only fills the rest once the answer is back

// how long it sits full before the content shows, so they see it finish
const FINISH_MS = 450;

export type LoadingStage = { at: number; label: string }; // label shown once progress reaches `at`

// the bar's percent & whether it should still show, stays up a moment after loading ends at 100%
export function useLoadingProgress(active: boolean, expectedMs: number) {
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(active);
  const wasActive = useRef(active);

  useEffect(() => {
    if (active) {
      wasActive.current = true;
      const start = performance.now();
      // a call that takes the usual time ends around 85%, a slow one keeps creeping toward 95%
      const tau = expectedMs / 2.3;
      const tick = () => setProgress(95 * (1 - Math.exp(-(performance.now() - start) / tau)));
      const frame = window.requestAnimationFrame(() => {
        setVisible(true);
        tick();
      });
      const timer = window.setInterval(tick, 120);
      return () => {
        window.cancelAnimationFrame(frame);
        window.clearInterval(timer);
      }; // cleanup
    } // if

    // it just finished, fill it up then hide it
    if (!wasActive.current) return;
    wasActive.current = false;
    const frame = window.requestAnimationFrame(() => setProgress(100));
    const timer = window.setTimeout(() => {
      setVisible(false);
      setProgress(0);
    }, FINISH_MS);
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    }; // cleanup
  }, [active, expectedMs]); // useEffect

  // the bar is visible while loading or for a moment after
  return { progress, visible };
} // useLoadingProgress

// the bar w the current step & the percent
export default function LoadingProgress({
  progress,
  stages,
  className = "",
}: {
  progress: number;
  stages: LoadingStage[];
  className?: string;
}) {
  // the current stage is the last one whose `at` is <= progress
  const done = progress >= 100;
  const stage = done ? "Done!" : ([...stages].reverse().find((item) => progress >= item.at) ?? stages[0]).label;
  const percent = Math.round(progress);

  // the bar is visible while loading or for a moment after
  return (
    <div className={className}>
      <div className="flex items-center justify-between gap-3 text-sm font-medium">
        <p className="text-neutral-600" role="status" aria-live="polite">
          {stage}
        </p>
        <span className="tabular-nums text-neutral-500">{percent}%</span>
      </div>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-valuetext={`${stage} ${percent}%`}
        className="mt-2 h-2 overflow-hidden rounded-full bg-black/10"
      >
        <div
          className={`h-full rounded-full transition-[width] duration-300 ease-out ${done ? "bg-green-600" : "bg-dawg"}`}
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
} // LoadingProgress
