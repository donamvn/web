import React, { useState } from 'react';
import { Play, Youtube } from 'lucide-react';

interface LiteYouTubeProps {
  youtubeId: string;
  title: string;
  thumbnail?: string;
}

export const LiteYouTube: React.FC<LiteYouTubeProps> = ({ youtubeId, title, thumbnail }) => {
  const [playing, setPlaying] = useState(false);
  const poster = thumbnail || `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`;

  if (playing) {
    return (
      <div className="relative w-full aspect-video bg-black rounded-xl overflow-hidden shadow-md">
        <iframe
          className="w-full h-full"
          src={`https://www.youtube-nocookie.com/embed/${youtubeId}?autoplay=1&rel=0`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setPlaying(true)}
      className="relative w-full aspect-video bg-slate-900 rounded-xl overflow-hidden group cursor-pointer block shadow-md text-left"
      aria-label={`Phát video: ${title}`}
    >
      <img
        src={poster}
        alt={title}
        loading="lazy"
        className="w-full h-full object-cover opacity-90 group-hover:scale-105 group-hover:opacity-75 transition duration-300"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="w-16 h-12 rounded-2xl bg-red-600/95 group-hover:bg-red-500 group-hover:scale-110 transition flex items-center justify-center shadow-xl">
          <Play className="w-7 h-7 text-white fill-white ml-0.5" />
        </div>
      </div>
      <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 bg-black/65 backdrop-blur px-2.5 py-1 rounded-full text-[11px] text-white font-medium">
        <Youtube className="w-3.5 h-3.5 text-red-400" />
        Nhúng YouTube • Bấm để phát
      </div>
    </button>
  );
};
