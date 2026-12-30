"use client";

import { useState } from "react";

export default function RecipeImage({
  src,
  name,
  className = "",
}: {
  src: string | null | undefined;
  name: string;
  className?: string;
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const url =
    src && (/^https:\/\//i.test(src) || /^\/(?!\/)/.test(src))
      ? src
      : null;

  return (
    <div className={`relative isolate overflow-hidden bg-[#E7F5E9] ${className}`}>
      {url && failedUrl !== url ? (
        <>
          <img
            src={url}
            alt={`Imagen ilustrativa de ${name}`}
            loading="lazy"
            decoding="async"
            onError={() => setFailedUrl(url)}
            className="h-full w-full object-cover"
          />
        </>
      ) : (
        <div className="flex h-full min-h-[64px] w-full flex-col items-center justify-center gap-1 p-2 text-center text-[#216B43]">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
            <circle cx="12" cy="12" r="8" />
            <path d="M12 8v8M9 9v3a3 3 0 0 0 6 0V9" />
          </svg>
          <span className="text-[10px] font-medium">Sin imagen</span>
        </div>
      )}
    </div>
  );
}
