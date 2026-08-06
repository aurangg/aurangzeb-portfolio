"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import { DownloadIcon } from "@/constants/icons";
import { prismicImageUrl } from "@/lib/prismicImage";

export default function PhotoLightbox({ photo, onClose, onDownload }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    if (!photo) return;
    setMounted(true);
    document.body.style.overflow = "hidden";
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [photo, onClose]);

  const handleClose = () => {
    setMounted(false);
    setTimeout(onClose, 200);
  };

  if (!photo) return null;

  return (
    <div
      className={`lightbox-backdrop ${mounted ? "lightbox-visible" : ""}`}
      onClick={handleClose}
    >
      <div className="lightbox-content" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="lightbox-close"
          onClick={handleClose}
          aria-label="Close"
        >
          ✕
        </button>
        <div className="lightbox-image-wrap">
          <Image
            src={prismicImageUrl(photo.url, { width: 1600, quality: 85 })}
            alt={photo.alt}
            width={photo.dimensions?.width || 1600}
            height={photo.dimensions?.height || 1600}
            className="lightbox-image"
          />
          <div
            className="download-btn lightbox-download"
            onClick={() => onDownload(photo.url, photo.alt)}
          >
            <DownloadIcon />
          </div>
        </div>
        <div className="lightbox-caption">
          <p className="picture-caption">{photo.albumHeading}</p>
          <p className="picture-caption opacity-05">{photo.alt}</p>
        </div>
      </div>
    </div>
  );
}
