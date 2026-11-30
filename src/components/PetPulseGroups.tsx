export function PetPulseGroups({ groups, played = 0 }: {
  groups: readonly number[];
  played?: number;
}) {
  let index = 0;
  return (
    <div className="flex flex-wrap gap-2" aria-hidden="true">
      {groups.map((beats, group) => (
        <div key={group} className="flex gap-1 rounded-lg border border-cyan-300/30 bg-slate-950/80 p-2">
          {Array.from({ length: beats }, (_, beat) => (
            <span key={beat} className={`size-3 rounded-full border border-cyan-200/60 ${++index <= played ? "bg-cyan-200" : "bg-cyan-950"}`} />
          ))}
        </div>
      ))}
    </div>
  );
}
