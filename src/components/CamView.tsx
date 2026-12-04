"use client";
import { Clock } from "./Clock";

/** Surveillance overlay drawn by the page, not baked into the picture. */
export function CamView({ cam, label, src, video, live, start, tz }: { cam: string; label: string; src: string; video: boolean; live: boolean; start: number; tz: string }) {
  return (
    <div className="cam">
      {video
        ? <video src={src} autoPlay muted loop playsInline controls={!live} />
        : <img src={src} alt="" />}
      <div className="osd t"><span>{cam} {label.toUpperCase()}</span><span className={live ? "rec" : ""}>{live ? "LIVE" : "PLAYBACK"}</span></div>
      <div className="osd b"><span><Clock start={start} tz={tz} /></span><span>NVR-2</span></div>
    </div>
  );
}
