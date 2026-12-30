import type { MoviePuzzle, SahSlidePrompt } from '../../server/types';

const POSTER_MAP: Partial<Record<MoviePuzzle['silhouetteKey'], string>> = {
  yjhd: '/images/movie_yjhd_poster.jpg',
  znmd: '/images/movie_znmd_poster.jpg',
  rrr: '/images/movie_rrr_poster.jpg',
  three_idiots: '/images/movie_three_idiots_poster.jpg',
  hangover: '/images/movie_hangover_poster.jpg',
  home_alone: '/images/movie_home_alone_poster.jpg',
  queen: '/images/movie_queen_poster.jpg',
};

export function MovieSilhouette({ kind }: { kind: MoviePuzzle['silhouetteKey'] }) {
  const src = POSTER_MAP[kind];
  if (src) {
    return (
      <div className="gallery-frame rounded-sm max-w-md w-full">
        <img
          src={src}
          alt="Vintage screenprint movie poster clue"
          className="w-full aspect-video object-cover rounded-[2px]"
        />
      </div>
    );
  }
  return (
    <div className="gallery-frame rounded-sm max-w-md w-full">
      <svg viewBox="0 0 320 180" className="w-full aspect-video rounded-[2px]" aria-label="Movie clue poster">
        <rect width="320" height="180" fill="#d99a26" />
        <rect y="128" width="320" height="52" fill="#0d4f49" />
        <rect x="8" y="62" width="128" height="68" rx="6" fill="#18181b" />
        <rect x="26" y="78" width="34" height="24" fill="#f5c451" opacity="0.85" />
        <rect x="78" y="78" width="34" height="24" fill="#f5c451" opacity="0.85" />
        <circle cx="152" cy="84" r="9" fill="#18181b" />
        <line x1="138" y1="98" x2="180" y2="98" stroke="#18181b" strokeWidth="6" />
        <circle cx="222" cy="80" r="10" fill="#18181b" />
        <path d="M208,142 L222,94 L236,142 Z" fill="#18181b" />
        <line x1="214" y1="104" x2="184" y2="98" stroke="#18181b" strokeWidth="5" />
      </svg>
    </div>
  );
}

export function SlideCartoon({ kind }: { kind: NonNullable<SahSlidePrompt['cartoonKey']> }) {
  const src =
    kind === 'nye_cc_all' ? '/images/sah_cartoon_cc_all.jpg' : '/images/sah_cartoon_resolutions.jpg';
  return (
    <div className="gallery-frame rounded-sm max-w-lg w-full mx-auto">
      <img
        src={src}
        alt={kind === 'nye_cc_all' ? 'Midnight reply-all cartoon' : 'New Year resolution standup cartoon'}
        className="w-full aspect-video object-cover rounded-[2px]"
      />
    </div>
  );
}
