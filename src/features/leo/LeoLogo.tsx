import React, { useEffect, useRef } from 'react';

interface LeoLogoProps {
  size?: number;
  active?: boolean;
  inverted?: boolean;
  className?: string;
}

const LEO_LOGO_VIDEO_SRC = '/assets/aistudio/Logo_reveal_animation_on_dark_918dbdf4_961cb3e0.mp4';

const getSizeClass = (size: number): string => {
  if (size <= 20) return 'h-5 w-5';
  if (size <= 26) return 'h-[26px] w-[26px]';
  if (size <= 28) return 'h-7 w-7';
  if (size <= 32) return 'h-8 w-8';
  return 'h-9 w-9';
};

/**
 * Animated Leo AI brand emblem powered by the custom dark logo reveal video.
 */
export const LeoLogo: React.FC<LeoLogoProps> = ({
  size = 36,
  active = false,
  className = '',
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = true;
    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {});
    }
  }, []);

  return (
    <span
      aria-hidden="true"
      data-testid="leo-brand-logo"
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border bg-[#14171A] transition ${getSizeClass(size)} ${
        active
          ? 'border-[#C4F135] shadow-[0_0_10px_rgba(196,241,53,0.35)]'
          : 'border-white/20'
      } ${className}`}
    >
      <video
        ref={videoRef}
        src={LEO_LOGO_VIDEO_SRC}
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
        disablePictureInPicture
        className="h-full w-full scale-[1.12] object-cover object-center pointer-events-none"
      />
    </span>
  );
};

