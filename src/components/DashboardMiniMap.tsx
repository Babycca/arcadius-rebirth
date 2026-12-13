"use client";

import { useEffect, useRef, useState } from "react";

// Mini-carte décorative du tableau de bord : l'image et les points fictifs
// apparaissent ENSEMBLE (fondu), une fois l'image chargée.
export default function DashboardMiniMap({
  imageUrl,
  dots,
  colors,
}: {
  imageUrl: string;
  dots: [number, number, number][];
  colors: string[];
}) {
  const [ready, setReady] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  // Image déjà en cache : onLoad peut ne jamais se déclencher.
  useEffect(() => {
    if (imgRef.current?.complete && imgRef.current.naturalWidth > 0) setReady(true);
  }, []);

  return (
    <div className="relative flex-1 rounded-lg overflow-hidden border border-white/[0.08] min-h-[180px] bg-black/20">
      <div className={`absolute inset-0 transition-opacity duration-500 ${ready ? "opacity-100" : "opacity-0"}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={imgRef}
          src={imageUrl}
          alt=""
          decoding="async"
          onLoad={() => setReady(true)}
          className="absolute inset-0 w-full h-full object-cover opacity-80"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
        {dots.map(([x, y, c], i) => (
          <span
            key={i}
            className="absolute w-1.5 h-1.5 rounded-full -translate-x-1/2 -translate-y-1/2 ring-2 ring-black/30"
            style={{ left: `${x}%`, top: `${y}%`, backgroundColor: colors[c] }}
          />
        ))}
      </div>
      <span className="absolute bottom-3 right-3 text-xs font-medium rounded-full px-3 py-1.5 bg-black/45 text-white/90">
        Ouvrir la carte →
      </span>
    </div>
  );
}
