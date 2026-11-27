import { useEffect, useRef, useState, type VideoHTMLAttributes } from "react";
import { useResolvedVideoSrc } from "@/lib/video-source";

/** فيديو يعرض غلافه فوراً، ولا ينزّل الفيديو كاملاً إلا عندما يضغط الزائر تشغيل. */
export function LazyVideo({ src, poster, className, ...rest }: { src: string } & Omit<VideoHTMLAttributes<HTMLVideoElement>, "src">) {
  const ref = useRef<HTMLVideoElement>(null);
  const [visible, setVisible] = useState(false);
  const [ready, setReady] = useState(false);
  const resolved = useResolvedVideoSrc(visible ? src : "");

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e?.isIntersecting) {
          setVisible(true);
        } else {
          el.pause();
        }
      },
      { rootMargin: "200px 0px", threshold: 0.15 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <video
      ref={ref}
      src={resolved || undefined}
      poster={poster}
      loop
      playsInline
      preload={visible ? "metadata" : "none"}
      onLoadedData={() => setReady(true)}
      className={`${className ?? ""} transition-opacity duration-500 ${ready || poster ? "opacity-100" : "opacity-0"}`}
      {...rest}
    />
  );
}
