import { act, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { usePulsePlayback } from "./usePulsePlayback";

afterEach(() => vi.useRealTimers());

it("plays one pet response per beat and pauses between groups", () => {
  vi.useFakeTimers();
  const onCue = vi.fn();
  const { result } = renderHook(() => usePulsePlayback(onCue));
  act(() => result.current.play([2, 1]));
  expect(result.current.played).toBe(1);
  act(() => vi.advanceTimersByTime(480));
  expect(result.current.played).toBe(2);
  act(() => vi.advanceTimersByTime(480));
  expect(result.current.played).toBe(2);
  act(() => vi.advanceTimersByTime(240));
  expect(result.current.played).toBe(3);
  expect(onCue).toHaveBeenLastCalledWith(expect.objectContaining({ description: "Group 2, beat 1 of 1." }));
  act(() => vi.runAllTimers());
  expect(result.current.playing).toBe(false);
});

it("stops without emitting old beats and cancels the timer on unmount", () => {
  vi.useFakeTimers();
  const onCue = vi.fn();
  const { result, unmount } = renderHook(() => usePulsePlayback(onCue));
  act(() => result.current.play([2, 2]));
  act(() => result.current.stop());
  act(() => vi.runAllTimers());
  expect(onCue).toHaveBeenCalledTimes(2);
  expect(onCue).toHaveBeenLastCalledWith(null);
  expect(result.current.played).toBe(0);
  act(() => result.current.play([1, 2]));
  unmount();
  expect(vi.getTimerCount()).toBe(0);
});
