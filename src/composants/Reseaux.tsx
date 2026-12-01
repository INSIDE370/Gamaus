/** Galerie des vidéos Instagram, lues uniquement lorsqu’elles sont visibles. */
import { useEffect, useRef } from "react";
import { restaurant } from "../donnees/restaurant";

const profile = "https://www.instagram.com/gamausfrance/";

const frames = [
  "DeT4TN-I5Ui",
  "Db8dx8loZLF",
  "DafuSEborJn",
  "Dd1zD8lOQ1O",
  "DdE3WnbhrOQ",
  "Dcyj6lroyej",
].map((code) => ({
  code,
  video: code === "DeT4TN-I5Ui" ? "/videos/instagram/reel.mp4" : `/videos/instagram/${code}.mp4`,
  src: code === "DeT4TN-I5Ui" ? "/videos/instagram/reel.jpg" : `/videos/instagram/${code}.jpg`,
  alt: "Vidéo Instagram de GAMAUS",
  href: `https://www.instagram.com/reel/${code}/`,
}));

function Reel({ frame }: { frame: (typeof frames)[number] }) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = true;
    video.defaultMuted = true;

    const play = () => {
      video.play().catch(() => undefined);
    };
    const observer = new IntersectionObserver(
      ([entry]) => {
        // Mettre les vidéos hors écran en pause limite les ressources consommées.
        if (entry.isIntersecting) play();
        else video.pause();
      },
      { threshold: 0.35 },
    );
    observer.observe(video);
    play();
    return () => observer.disconnect();
  }, []);

  return (
    <a
      href={frame.href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${frame.alt}. Ouvrir Instagram`}
      className="group relative block aspect-[9/16] overflow-hidden rounded-2xl border-[3px] border-ink bg-ink"
    >
      <img
        src={frame.src}
        alt={frame.alt}
        loading="lazy"
        decoding="async"
        className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-[1.06]"
      />
      <video
        ref={videoRef}
        className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-[1.06]"
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        poster={frame.src}
      >
        <source src={frame.video} type="video/mp4" />
      </video>
    </a>
  );
}

export function Moments() {
  const instagram = restaurant.socials.find((social) => social.name === "Instagram");
  const href = instagram?.href ?? profile;

  return (
    <section id="reseaux" className="scroll-mt-24 py-20 pb-32 md:py-28 md:pb-36" aria-labelledby="moments-titre">
      <div className="mx-auto w-full max-w-[1312px] px-4">
        <div className="mb-12 flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="eyebrow">Les réseaux</p>
            <h2 id="moments-titre" className="big-title">
              Entre amis,
              <br />
              <em>ou à la maison.</em>
            </h2>
          </div>
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="font-display text-[clamp(36px,5vw,64px)] leading-none text-fire uppercase transition-colors hover:text-leaf"
          >
            @gamausfrance ↗
          </a>
        </div>
        <ul className="grid grid-cols-2 gap-3.5 md:grid-cols-3 lg:grid-cols-6">
          {frames.map((frame, index) => (
            <li key={frame.code} className={`${index % 2 === 1 ? "lg:translate-y-7" : ""} ${index >= 4 ? "hidden md:block" : ""}`}>
              <Reel frame={frame} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
