import { getCanonicalSession } from "@/lib/schools/canonicalSequence";
import {
  BEHIND_THE_PICTURE_PIXEL_GRID,
  BEHIND_THE_PICTURE_PIXEL_KEY,
  type BehindThePictureSession,
  type BehindThePictureWorksheetTask,
  behindThePictureTimingTotal,
  frameRulePositions,
} from "@/lib/schools/behindThePicturePack";
import {
  behindThePictureCurriculumFor,
  behindThePictureLearningAreas,
  BEHIND_THE_PICTURE_SESSION_CODES,
} from "@/lib/schools/behindThePictureCurriculum";

const ARTICLE =
  "behind-picture-page mx-auto max-w-4xl rounded-3xl border border-slate-200 bg-white p-6 shadow-sm print:rounded-none print:border-0 print:p-0 print:shadow-none md:p-8";

const COLOUR_BY_CODE = new Map(
  BEHIND_THE_PICTURE_PIXEL_KEY.map((entry) => [entry.code, entry.colour]),
);

/**
 * The Lesson 1 creature drawn from its number grid. Optional crop shows only
 * part of the grid, so Lesson 3 can demonstrate framing with the same art.
 */
export function PixelCreature({
  size = 96,
  crop,
  label,
}: {
  size?: number;
  crop?: { x: number; y: number; width: number; height: number };
  label: string;
}) {
  const rows = BEHIND_THE_PICTURE_PIXEL_GRID.length;
  const cols = BEHIND_THE_PICTURE_PIXEL_GRID[0].length;
  const view = crop ?? { x: 0, y: 0, width: cols, height: rows };
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`${view.x} ${view.y} ${view.width} ${view.height}`}
      width={size}
      height={(size * view.height) / view.width}
      shapeRendering="crispEdges"
      className="block"
    >
      {BEHIND_THE_PICTURE_PIXEL_GRID.flatMap((row, y) =>
        row.map((code, x) =>
          code === 0 ? null : (
            <rect
              key={`${x}-${y}`}
              x={x}
              y={y}
              width={1}
              height={1}
              fill={COLOUR_BY_CODE.get(code)}
            />
          ),
        ),
      )}
    </svg>
  );
}

function SectionHeading({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="mt-6 text-lg font-semibold text-slate-950">{children}</h3>
  );
}

function BulletList({ items }: { items: readonly string[] }) {
  return (
    <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-6 text-slate-800">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

function WritingLines({ count }: { count: number }) {
  return (
    <div aria-hidden="true" className="mt-2 space-y-6">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="h-px border-b border-slate-400" />
      ))}
      <div />
    </div>
  );
}

function PixelGridWorksheet() {
  return (
    <div className="mt-3 flex flex-wrap items-start gap-6">
      <div
        className="max-w-full overflow-x-auto print:overflow-visible"
        role="region"
        aria-label="Table (scrolls sideways on small screens)"
        tabIndex={0}
      >
        <table
          className="border-collapse text-center text-xs"
          aria-label="Mystery creature number grid, 12 rows by 12 columns"
        >
          <tbody>
            {BEHIND_THE_PICTURE_PIXEL_GRID.map((row, y) => (
              <tr key={y}>
                {row.map((code, x) => (
                  <td
                    key={x}
                    className="h-5 w-5 border border-slate-400 font-mono text-slate-700 sm:h-6 sm:w-6 print:h-8 print:w-8"
                  >
                    {code}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="text-sm">
        <p className="font-semibold">Key</p>
        <ul className="mt-1 space-y-1">
          {BEHIND_THE_PICTURE_PIXEL_KEY.map((entry) => (
            <li key={entry.code}>
              <span className="font-mono font-semibold">{entry.code}</span> ={" "}
              {entry.label}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function FrameStrip({ count, label }: { count: number; label: string }) {
  return (
    <ol
      aria-label={label}
      className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6 print:grid-cols-6"
    >
      {Array.from({ length: count }, (_, index) => (
        <li
          key={index}
          className="flex h-28 flex-col justify-between rounded-lg border-2 border-slate-400 p-1 text-xs text-slate-600"
        >
          <span className="font-semibold">Frame {index + 1}</span>
        </li>
      ))}
    </ol>
  );
}

function ComicFrames({ count }: { count: number }) {
  return (
    <ol
      aria-label="Blank comic panels"
      className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3 print:grid-cols-3"
    >
      {Array.from({ length: count }, (_, index) => (
        <li
          key={index}
          className="flex h-40 flex-col justify-between rounded-lg border-2 border-slate-400 p-2 text-xs text-slate-600"
        >
          <span className="font-semibold">Panel {index + 1}</span>
          <span className="border-t border-slate-300 pt-1">Caption:</span>
        </li>
      ))}
    </ol>
  );
}

function WorksheetTask({
  task,
  session,
  index,
}: {
  task: BehindThePictureWorksheetTask;
  session: BehindThePictureSession;
  index: number;
}) {
  const prompt = (
    <p className="text-sm font-semibold leading-6 text-slate-900">
      {index + 1}. {task.prompt}
    </p>
  );
  switch (task.kind) {
    case "lines":
      return (
        <div>
          {prompt}
          <WritingLines count={task.lines} />
        </div>
      );
    case "pixel-grid":
      return (
        <div>
          {prompt}
          <PixelGridWorksheet />
        </div>
      );
    case "sort":
      return (
        <div>
          {prompt}
          <p className="mt-1 text-sm text-slate-700">
            Details: {task.items.join(" · ")}
          </p>
          <div className="mt-2 grid grid-cols-2 gap-3">
            {task.columns.map((column) => (
              <div
                key={column}
                className="min-h-28 rounded-lg border-2 border-dashed border-slate-400 p-2 text-sm font-semibold"
              >
                {column}
              </div>
            ))}
          </div>
        </div>
      );
    case "scenario-table":
      return (
        <div>
          {prompt}
          <div
            className="max-w-full overflow-x-auto print:overflow-visible"
            role="region"
            aria-label="Table (scrolls sideways on small screens)"
            tabIndex={0}
          >
            <table className="mt-2 w-full border-collapse text-left text-xs">
              <thead>
                <tr>
                  <th className="border border-slate-400 p-1">Scenario</th>
                  {task.columns.map((column) => (
                    <th
                      key={column}
                      className="w-20 border border-slate-400 p-1 text-center"
                    >
                      {column}
                    </th>
                  ))}
                  <th className="w-40 border border-slate-400 p-1">Reason</th>
                </tr>
              </thead>
              <tbody>
                {(session.scenarios ?? []).map((scenario) => (
                  <tr key={scenario.card}>
                    <td className="border border-slate-400 p-1 leading-5">
                      {scenario.card}
                    </td>
                    {task.columns.map((column) => (
                      <td
                        key={column}
                        className="border border-slate-400 p-1 text-center"
                        aria-label={`Tick if ${column}`}
                      >
                        ☐
                      </td>
                    ))}
                    <td className="border border-slate-400 p-1" />
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      );
    case "caption-panels":
      return (
        <div>
          {prompt}
          <div className="mt-3 grid grid-cols-2 gap-3">
            {Array.from({ length: task.count }, (_, panel) => (
              <div
                key={panel}
                className="flex h-44 flex-col justify-between rounded-lg border-2 border-slate-400 p-2 text-xs text-slate-600"
              >
                <span className="font-semibold">
                  Picture {panel === 0 ? "A" : "B"}
                </span>
                <span className="border-t border-slate-300 pt-1">Caption:</span>
              </div>
            ))}
          </div>
        </div>
      );
    case "frames":
      return (
        <div>
          {prompt}
          {task.count === 3 ? (
            <ComicFrames count={task.count} />
          ) : (
            <FrameStrip
              count={task.count}
              label={`${task.count} blank animation frames`}
            />
          )}
        </div>
      );
    case "track-frames": {
      const squares = session.frameRule?.trackLength ?? 12;
      return (
        <div>
          {prompt}
          <ol
            className="mt-3 space-y-2"
            aria-label={`${task.count} frames, each a track of ${squares} squares`}
          >
            {Array.from({ length: task.count }, (_, frame) => (
              <li key={frame} className="flex items-center gap-2 text-xs">
                <span className="w-16 shrink-0 font-semibold">
                  Frame {frame + 1}
                </span>
                <span
                  className="grid flex-1 gap-0.5"
                  style={{
                    gridTemplateColumns: `repeat(${squares}, minmax(0, 1fr))`,
                  }}
                >
                  {Array.from({ length: squares }, (_, cell) => (
                    <span
                      key={cell}
                      className="flex h-7 items-end justify-center border border-slate-400 text-[0.6rem] text-slate-500"
                    >
                      {cell + 1}
                    </span>
                  ))}
                </span>
              </li>
            ))}
          </ol>
        </div>
      );
    }
    case "checklist":
      return (
        <div>
          {prompt}
          <ul className="mt-2 space-y-3 text-sm">
            {task.items.map((item) => (
              <li key={item}>
                <p>☐ {item}</p>
                <div
                  aria-hidden="true"
                  className="mt-4 h-px border-b border-slate-400"
                />
              </li>
            ))}
          </ul>
        </div>
      );
    case "box":
      return (
        <div>
          {prompt}
          <div
            aria-hidden="true"
            className="mt-2 rounded-lg border-2 border-slate-400"
            style={{ height: `${task.height}rem` }}
          />
        </div>
      );
    case "credit-line":
      return (
        <div>
          {prompt}
          <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-4 text-sm">
            {[
              "T — Title",
              "A — Author (creator)",
              "S — Source (where it came from)",
              "L — Licence (the permission I was given)",
            ].map((part) => (
              <div key={part} className="contents">
                <dt className="font-semibold">{part}</dt>
                <dd className="border-b border-slate-400" />
              </div>
            ))}
          </dl>
        </div>
      );
    case "position-table": {
      const rule = session.frameRule;
      const frames = rule ? rule.frames : 6;
      return (
        <div>
          {prompt}
          <div
            className="max-w-full overflow-x-auto print:overflow-visible"
            role="region"
            aria-label="Table (scrolls sideways on small screens)"
            tabIndex={0}
          >
            <table className="mt-2 border-collapse text-center text-sm">
              <tbody>
                <tr>
                  <th className="border border-slate-400 px-3 py-1 text-left">
                    Frame
                  </th>
                  {Array.from({ length: frames }, (_, i) => (
                    <td key={i} className="w-12 border border-slate-400 py-1">
                      {i + 1}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th className="border border-slate-400 px-3 py-1 text-left">
                    Square
                  </th>
                  {Array.from({ length: frames }, (_, i) => (
                    <td
                      key={i}
                      className="h-8 w-12 border border-slate-400 py-1"
                    >
                      {i === 0 && rule ? rule.start : ""}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      );
    }
  }
}

function TeacherExtras({ session }: { session: BehindThePictureSession }) {
  return (
    <>
      {session.labelCard ? (
        <>
          <SectionHeading>{session.labelCard.title}</SectionHeading>
          <div
            className="max-w-full overflow-x-auto print:overflow-visible"
            role="region"
            aria-label="Table (scrolls sideways on small screens)"
            tabIndex={0}
          >
            <table className="mt-2 w-full border-collapse text-left text-sm">
              <thead>
                <tr>
                  <th className="border border-slate-300 p-2">Label field</th>
                  <th className="border border-slate-300 p-2">Value</th>
                  <th className="border border-slate-300 p-2">Teacher note</th>
                </tr>
              </thead>
              <tbody>
                {session.labelCard.rows.map((row) => (
                  <tr key={row.field}>
                    <td className="border border-slate-300 p-2 font-semibold">
                      {row.field}
                    </td>
                    <td className="border border-slate-300 p-2">{row.value}</td>
                    <td className="border border-slate-300 p-2">
                      {row.teacherNote}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <SectionHeading>Answer key: the decoded creature</SectionHeading>
          <div className="mt-2 flex items-center gap-4">
            <PixelCreature
              size={120}
              label="Decoded mystery creature: a round green creature with dark eyes, pink cheeks and a smile"
            />
            <p className="text-sm leading-6 text-slate-700">
              144 pixels in total (12 × 12). The line of symmetry runs down the
              middle, between columns 6 and 7.
            </p>
          </div>
        </>
      ) : null}
      {session.scenarios ? (
        <>
          <SectionHeading>Scenario cards and teacher notes</SectionHeading>
          <ol className="mt-2 list-decimal space-y-2 pl-5 text-sm leading-6">
            {session.scenarios.map((scenario) => (
              <li key={scenario.card}>
                <span className="font-semibold">{scenario.card}</span>{" "}
                <span className="text-slate-700">— {scenario.teacherNote}</span>
              </li>
            ))}
          </ol>
        </>
      ) : null}
      {session.captionPairs ? (
        <>
          <SectionHeading>
            Same creature, new story (show on the board)
          </SectionHeading>
          <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-3 print:grid-cols-3">
            <figure className="rounded-xl border border-slate-300 p-3">
              <PixelCreature size={96} label="The creature, uncropped" />
              <figcaption className="mt-2 text-sm font-semibold">
                “{session.captionPairs[0].a}”
              </figcaption>
            </figure>
            <figure className="rounded-xl border border-slate-300 p-3">
              <PixelCreature size={96} label="The same creature, uncropped" />
              <figcaption className="mt-2 text-sm font-semibold">
                “{session.captionPairs[0].b}”
              </figcaption>
            </figure>
            <figure className="rounded-xl border border-slate-300 p-3">
              <PixelCreature
                size={96}
                crop={{ x: 3, y: 2, width: 6, height: 4 }}
                label="The same creature, cropped to just its eyes"
              />
              <figcaption className="mt-2 text-sm font-semibold">
                Cropped to just the eyes: is it happy, worried or angry? The
                smile is outside the frame.
              </figcaption>
            </figure>
          </div>
          <p className="mt-2 text-sm text-slate-700">
            Second caption pair for practice: “{session.captionPairs[1].a}” / “
            {session.captionPairs[1].b}”.
          </p>
        </>
      ) : null}
      {session.detectiveQuestions ? (
        <>
          <SectionHeading>Picture detective questions</SectionHeading>
          <BulletList items={session.detectiveQuestions} />
        </>
      ) : null}
      {session.creditExample ? (
        <>
          <SectionHeading>Worked TASL example</SectionHeading>
          <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
            <dt className="font-semibold">Title</dt>
            <dd>{session.creditExample.title}</dd>
            <dt className="font-semibold">Author</dt>
            <dd>{session.creditExample.author}</dd>
            <dt className="font-semibold">Source</dt>
            <dd>{session.creditExample.source}</dd>
            <dt className="font-semibold">Licence</dt>
            <dd>{session.creditExample.licence}</dd>
          </dl>
          <p className="mt-2 rounded-lg bg-slate-100 p-2 text-sm">
            Credit line: {session.creditExample.line}
          </p>
        </>
      ) : null}
      {session.frameRule ? (
        <>
          <SectionHeading>
            Example frames: “{session.frameRule.description}”
          </SectionHeading>
          <ol
            className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3 print:grid-cols-3"
            aria-label="Six example animation frames"
          >
            {frameRulePositions(session.frameRule).map((square, index) => (
              <li
                key={square}
                className="rounded-lg border border-slate-300 p-2 text-xs"
              >
                <p className="font-semibold">
                  Frame {index + 1}: square {square}
                </p>
                <svg
                  viewBox={`0 0 ${session.frameRule!.trackLength} 1.4`}
                  className="mt-1 w-full"
                  role="img"
                  aria-label={`Creature on square ${square} of ${session.frameRule!.trackLength}`}
                >
                  {Array.from(
                    { length: session.frameRule!.trackLength },
                    (_, cell) => (
                      <rect
                        key={cell}
                        x={cell + 0.05}
                        y={0.2}
                        width={0.9}
                        height={0.9}
                        fill={cell + 1 === square ? "#34d399" : "none"}
                        stroke="#94a3b8"
                        strokeWidth={0.04}
                      />
                    ),
                  )}
                </svg>
              </li>
            ))}
          </ol>
          <p className="mt-2 text-sm text-slate-700">
            Pattern: {frameRulePositions(session.frameRule).join(", ")} — add{" "}
            {session.frameRule.step} each frame. Frame 10 would be square{" "}
            {session.frameRule.start + 9 * session.frameRule.step}, which is
            past the end of a {session.frameRule.trackLength}-square track, so
            it needs a branch such as “turn around at the edge”.
          </p>
        </>
      ) : null}
    </>
  );
}

export function BehindThePictureTeacherPlan({
  session,
}: {
  session: BehindThePictureSession;
}) {
  const codes = BEHIND_THE_PICTURE_SESSION_CODES[session.id];
  const curriculum = behindThePictureCurriculumFor(session.id);
  const areas = behindThePictureLearningAreas(codes);
  const buildsOn = getCanonicalSession(session.buildsOn);
  return (
    <article
      id={session.slug}
      className={ARTICLE}
      aria-labelledby={`${session.slug}-heading`}
    >
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-emerald-800">
        Behind the Picture · Years 3–6 · Lesson {session.number} · Teacher plan
      </p>
      <h2
        id={`${session.slug}-heading`}
        className="mt-2 text-2xl font-semibold text-slate-950"
      >
        Lesson {session.number}: {session.title}
      </h2>
      <p className="mt-1 text-sm text-slate-600">
        About {behindThePictureTimingTotal(session)} minutes · unplugged ·{" "}
        {areas.join(" · ")}
        {buildsOn
          ? ` · extends core Lesson ${buildsOn.number}: ${buildsOn.title}`
          : ""}
      </p>

      <SectionHeading>Learning intention</SectionHeading>
      <p className="mt-2 text-sm leading-6">{session.learningIntention}</p>
      <SectionHeading>Success criteria</SectionHeading>
      <BulletList items={session.successCriteria} />
      <SectionHeading>Key idea for the teacher</SectionHeading>
      <p className="mt-2 text-sm leading-6">{session.keyIdea}</p>
      <SectionHeading>Materials</SectionHeading>
      <BulletList items={session.materials} />

      <SectionHeading>Lesson plan</SectionHeading>
      <div
        className="max-w-full overflow-x-auto print:overflow-visible"
        role="region"
        aria-label="Table (scrolls sideways on small screens)"
        tabIndex={0}
      >
        <table className="mt-2 w-full border-collapse text-left text-sm">
          <thead>
            <tr>
              <th className="border border-slate-300 p-2">Min</th>
              <th className="border border-slate-300 p-2">Step</th>
              <th className="border border-slate-300 p-2">Teacher</th>
              <th className="border border-slate-300 p-2">Students</th>
            </tr>
          </thead>
          <tbody>
            {session.timings.map((step) => (
              <tr key={step.id} className="align-top">
                <td className="border border-slate-300 p-2 font-semibold">
                  {step.minutes}
                </td>
                <td className="border border-slate-300 p-2 font-semibold">
                  {step.title}
                </td>
                <td className="border border-slate-300 p-2">
                  {step.teacherDoes}
                </td>
                <td className="border border-slate-300 p-2">
                  {step.studentsDo}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <SectionHeading>Teacher script</SectionHeading>
      <dl className="mt-2 space-y-2 text-sm leading-6">
        {session.teacherScript.map((line) => (
          <div key={line.cue}>
            <dt className="font-semibold">{line.cue}</dt>
            <dd>“{line.say}”</dd>
          </div>
        ))}
      </dl>

      <TeacherExtras session={session} />

      <SectionHeading>Differentiation</SectionHeading>
      <p className="mt-2 text-sm font-semibold">Support</p>
      <BulletList items={session.differentiation.support} />
      <p className="mt-2 text-sm font-semibold">Extension</p>
      <BulletList items={session.differentiation.extension} />
      <p className="mt-2 text-sm font-semibold">EAL/D</p>
      <p className="mt-1 text-sm leading-6">
        Pre-teach: {session.differentiation.eald.preteach.join(", ")}.
      </p>
      <BulletList items={session.differentiation.eald.sentenceStarters} />

      <SectionHeading>Word wall</SectionHeading>
      <dl className="mt-2 grid grid-cols-1 gap-2 text-sm sm:grid-cols-2 print:grid-cols-2">
        {session.vocab.map((entry) => (
          <div
            key={entry.word}
            className="rounded-lg border border-slate-200 p-2"
          >
            <dt className="font-semibold">{entry.word}</dt>
            <dd>{entry.meaning}</dd>
          </div>
        ))}
      </dl>

      <SectionHeading>Discussion questions</SectionHeading>
      <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm leading-6">
        {session.discussionQuestions.map((question) => (
          <li key={question}>{question}</li>
        ))}
      </ol>

      <SectionHeading>Assessment rubric</SectionHeading>
      <div
        className="max-w-full overflow-x-auto print:overflow-visible"
        role="region"
        aria-label="Table (scrolls sideways on small screens)"
        tabIndex={0}
      >
        <table className="mt-2 w-full border-collapse text-left text-sm">
          <thead>
            <tr>
              <th className="border border-slate-300 p-2">Criterion</th>
              <th className="border border-slate-300 p-2">Working towards</th>
              <th className="border border-slate-300 p-2">At the intention</th>
              <th className="border border-slate-300 p-2">
                Above the intention
              </th>
            </tr>
          </thead>
          <tbody>
            {session.rubric.map((row) => (
              <tr key={row.criterion} className="align-top">
                <td className="border border-slate-300 p-2 font-semibold">
                  {row.criterion}
                </td>
                <td className="border border-slate-300 p-2">
                  {row.workingTowards}
                </td>
                <td className="border border-slate-300 p-2">{row.at}</td>
                <td className="border border-slate-300 p-2">{row.above}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-1 text-xs text-slate-600">
        Rubric levels describe this lesson’s intention only. They are not
        official achievement standards.
      </p>

      <SectionHeading>
        Australian Curriculum v9 content descriptions
      </SectionHeading>
      <ul className="mt-2 space-y-2 text-sm leading-6">
        {curriculum.map((item) => (
          <li key={item.code}>
            <span className="font-semibold">{item.code}</span> — “{item.wording}
            ”
          </li>
        ))}
      </ul>

      <SectionHeading>Stopping point and safety</SectionHeading>
      <p className="mt-2 text-sm leading-6">{session.stoppingPoint}</p>
      <p className="mt-2 text-sm leading-6">{session.safetyNote}</p>
    </article>
  );
}

export function BehindThePictureWorksheet({
  session,
}: {
  session: BehindThePictureSession;
}) {
  return (
    <article
      id={`${session.slug}-worksheet`}
      className={ARTICLE}
      aria-labelledby={`${session.slug}-worksheet-heading`}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-300 pb-2 text-sm">
        <span>First name or class alias: ____________________</span>
        <span>Date: ____________</span>
      </div>
      <h2
        id={`${session.slug}-worksheet-heading`}
        className="mt-3 text-2xl font-semibold text-slate-950"
      >
        {session.worksheet.title}
      </h2>
      <p className="mt-1 text-sm leading-6 text-slate-700">
        {session.worksheet.instructions}
      </p>
      <div className="mt-3 rounded-xl border border-slate-300 p-3">
        <p className="text-sm font-semibold">Today I am learning to…</p>
        <p className="text-sm leading-6">{session.learningIntention}</p>
        <p className="mt-2 text-sm font-semibold">
          I will know I can do it when…
        </p>
        <ul className="mt-1 space-y-1 text-sm leading-6">
          {session.successCriteria.map((criterion) => (
            <li key={criterion}>☐ {criterion}</li>
          ))}
        </ul>
      </div>
      <div className="mt-4 space-y-6">
        {session.worksheet.tasks.map((task, index) => (
          <div key={`${task.kind}-${index}`} className="behind-picture-task">
            <WorksheetTask task={task} session={session} index={index} />
          </div>
        ))}
      </div>
    </article>
  );
}
