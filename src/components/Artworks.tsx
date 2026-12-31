import type { MoviePuzzle, SahSlidePrompt } from '../../server/types';

const POSTER_MAP: Record<MoviePuzzle['silhouetteKey'], string> = {
  yjhd: '/images/movie_yjhd_poster.jpg',
  znmd: '/images/movie_znmd_poster.jpg',
  rrr: '/images/movie_rrr_poster.jpg',
  three_idiots: '/images/movie_three_idiots_poster.jpg',
  hangover: '/images/movie_hangover_poster.jpg',
  home_alone: '/images/movie_home_alone_poster.jpg',
  queen: '/images/movie_queen_poster.jpg',
  ddlj: '/images/movie_ddlj_poster.jpg',
  inception: '/images/movie_inception_poster.jpg',
  wolf: '/images/movie_wolf_poster.jpg',
  inside_out: '/images/movie_inside_out_poster.jpg',
  jurassic: '/images/movie_jurassic_poster.jpg',
};

export function MovieSilhouette({ kind }: { kind: MoviePuzzle['silhouetteKey'] }) {
  return (
    <div className="gallery-frame rounded-sm max-w-md w-full">
      <img
        src={POSTER_MAP[kind]}
        alt="Vintage screenprint movie poster clue"
        className="w-full aspect-video object-cover rounded-[2px]"
      />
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
