import { useState } from "react";

export default function Gallery({ images = [], alt }) {
  const [active, setActive] = useState(0);

  if (images.length === 0) {
    return (
      <div className="flex h-72 items-center justify-center rounded-2xl bg-sage text-plum">
        Photos coming soon
      </div>
    );
  }

  return (
    <div>
      <img
        src={images[active].url}
        alt={`${alt}, photo ${active + 1}`}
        className="h-72 w-full rounded-2xl object-cover md:h-96"
      />
      {images.length > 1 && (
        <div className="mt-3 flex gap-2 overflow-x-auto">
          {images.map((img, i) => (
            <button
              key={img._id || img.url}
              onClick={() => setActive(i)}
              aria-label={`Show photo ${i + 1}`}
              className={`h-16 w-24 shrink-0 overflow-hidden rounded-lg border-2 ${
                i === active ? "border-rose" : "border-transparent"
              }`}
            >
              <img src={img.url} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
