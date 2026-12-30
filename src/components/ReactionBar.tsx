const EMOJIS = ['🥂', '🎆', '🍾', '😂', '🎉', '🔥', '👏', '🥳'];

export function ReactionBar({ onReact }: { onReact: (emoji: string) => void }) {
  return (
    <footer className="deco-frame rounded-2xl bg-[#0e242c]/94 px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-2">
      <span className="text-xs uppercase tracking-[0.18em] text-[#e7c275] font-semibold">
        Raise a Toast (Live Reactions)
      </span>
      <div className="flex flex-wrap items-center gap-1.5">
        {EMOJIS.map((emoji) => (
          <button
            key={emoji}
            type="button"
            onClick={() => onReact(emoji)}
            className="btn-velvet text-lg px-2.5 py-1 rounded-full hover:scale-110 transition cursor-pointer"
            aria-label={`Send ${emoji} reaction`}
          >
            {emoji}
          </button>
        ))}
      </div>
    </footer>
  );
}
