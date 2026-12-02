import type { ActivityResult } from "@/lib/tools/activities";
/** Exact diagrams and child-authored word review; no generated narrative or grading. */
export function ForgeResultDetails({ result }: { result: ActivityResult }) {
  return (
    <>
      {result.robotPath && <ForgeRobotRoute path={result.robotPath} />}
      {result.writingReview && (
        <section
          aria-label="Word explorer"
          className="space-y-2 rounded-lg border border-slate-600 p-3"
        >
          <h3 className="font-semibold">Word explorer</h3>
          <p>
            {result.writingReview.distinctWords} different words in your chosen
            story. These are observations, not a writing score.
          </p>
          {result.writingReview.repeatedWords.length > 0 && (
            <p>
              Repeated words: {result.writingReview.repeatedWords.join(", ")}.
            </p>
          )}
          <ul className="list-inside list-disc">
            {result.writingReview.prompts.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

export function ForgeRobotRoute({
  path,
}: { path: NonNullable<ActivityResult["robotPath"]> }) {
  const points = [...path, { x: 2, y: 2 }];
  const minX = Math.min(0, ...points.map((p) => p.x)),
    maxX = Math.max(2, ...points.map((p) => p.x));
  const minY = Math.min(0, ...points.map((p) => p.y)),
    maxY = Math.max(2, ...points.map((p) => p.y));
  const x = (n: number) => 25 + ((n - minX) / (maxX - minX)) * 270;
  const y = (n: number) => 195 - ((n - minY) / (maxY - minY)) * 170;
  return (
    <figure className="mx-auto max-w-sm rounded-xl border border-slate-600 bg-slate-950 p-3">
      <svg
        viewBox="0 0 320 220"
        className="w-full"
        role="img"
        aria-label={`Robot route: ${path.map((p) => `(${p.x}, ${p.y})`).join(", ")}. Goal (2, 2).`}
      >
        <path
          d={`M${x(minX)},${y(0)}H${x(maxX)} M${x(0)},${y(minY)}V${y(maxY)}`}
          stroke="#64748b"
          fill="none"
        />
        <polyline
          points={path.map((p) => `${x(p.x)},${y(p.y)}`).join(" ")}
          stroke="#5eead4"
          strokeWidth="3"
          fill="none"
        />
        <circle cx={x(0)} cy={y(0)} r="6" fill="#67e8f9" />
        <path
          d={`M${x(2) - 6},${y(2) + 10}v-23h17l-5,5 5,5h-17`}
          fill="#facc15"
          stroke="#facc15"
          strokeLinejoin="round"
          strokeWidth="2"
        />
        <g transform={`translate(${x(path.at(-1)!.x)},${y(path.at(-1)!.y)})`}>
          <rect x="-11" y="-9" width="22" height="18" rx="4" fill="#67e8f9" />
          <path
            d="M0 -9v-5m-4 12h.5m7 0h.5m-8 5h8"
            stroke="#0f172a"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </g>
      </svg>
      <figcaption>
        Follow the line to see where the robot went. The flag marks the finish.
      </figcaption>
    </figure>
  );
}
