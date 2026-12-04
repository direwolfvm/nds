// Site plan for the Security screen. Drawn from the layout in docs/STORY_BIBLE.md.
// Server component: it is handed only the cameras this terminal may see.

const AISLES = ["A", "B", "C", "D", "E", "F", "G", "H"];
const aisleX = (i: number) => 86 + i * 50;

// Where each camera sits and the way it looks (degrees, 0 = north, clockwise).
const MOUNT: Record<string, { x: number; y: number; look: number }> = {
  "CAM-01": { x: 596, y: 338, look: 300 },
  "CAM-02": { x: 104, y: 330, look: 180 },
  "CAM-03": { x: 478, y: 206, look: 90 },
  "CAM-04": { x: aisleX(2) + 25, y: 236, look: 0 },
  "CAM-05": { x: 68, y: 262, look: 135 },
  "CAM-06": { x: 560, y: 96, look: 45 },
  "CAM-07": { x: 150, y: 120, look: 300 },
  "CAM-08": { x: 480, y: 120, look: 270 },
  "CAM-09": { x: 300, y: 62, look: 0 },
};

export function FloorPlan({ cams, sel }: { cams: { id: string; label: string }[]; sel?: string }) {
  return (
    <div className="plan">
      <svg viewBox="0 0 640 380" role="img" aria-label="Site plan with camera positions">
        <rect x="0" y="0" width="640" height="380" fill="#f2f2ee" />
        {/* yard fence and gate */}
        <path d="M30 318 V366 H500 M540 366 H622 V140" fill="none" stroke="#5d6772" strokeDasharray="5 3" />
        <text x="520" y="371" textAnchor="middle" fill="#5d6772">GATE</text>
        <text x="330" y="346" textAnchor="middle" fill="#5d6772">YARD</text>
        {/* Pad 9 and apron */}
        <rect x="230" y="10" width="140" height="34" fill="none" stroke="#5d6772" strokeDasharray="2 3" />
        <text x="300" y="31" textAnchor="middle" fill="#5d6772">PAD 9</text>
        <text x="590" y="50" textAnchor="middle" fill="#5d6772">APRON</text>
        {/* building */}
        <rect x="60" y="70" width="470" height="240" fill="#fff" stroke="#1e3553" strokeWidth="3" />
        <rect x="60" y="70" width="110" height="64" fill="#e6eaee" stroke="#1e3553" />
        <text x="115" y="107" textAnchor="middle" fontWeight="bold">ZONE R</text>
        <rect x="170" y="70" width="360" height="64" fill="none" stroke="#1e3553" />
        <text x="350" y="107" textAnchor="middle" fontWeight="bold">ZONE S</text>
        {AISLES.map((a, i) => (
          <g key={a}>
            <rect x={aisleX(i)} y="150" width="14" height="86" fill="#c9d3de" stroke="#5d6772" />
            <text x={aisleX(i) + 7} y="147" textAnchor="middle" fontWeight="bold">{a}</text>
          </g>
        ))}
        <rect x="60" y="254" width="92" height="56" fill="none" stroke="#1e3553" />
        <text x="112" y="284" textAnchor="middle">BREAK</text>
        <text x="112" y="300" textAnchor="middle">ROOM</text>
        <rect x="152" y="254" width="80" height="56" fill="none" stroke="#1e3553" />
        <text x="192" y="288" textAnchor="middle">ADMIN</text>
        <text x="470" y="292" textAnchor="middle" fill="#5d6772">RECEIVING</text>
        {/* entrance porch */}
        <rect x="88" y="310" width="32" height="12" fill="#fff" stroke="#1e3553" />
        <text x="150" y="336" fill="#5d6772">ENTRANCE</text>
        {/* truck docks on the east wall */}
        {[1, 2, 3, 4].map((n) => (
          <g key={n}>
            <rect x="528" y={132 + n * 34} width="16" height="20" fill="#fff" stroke="#1e3553" />
            <text x="550" y={148 + n * 34} fontWeight="bold">{n}</text>
          </g>
        ))}
        <text x="552" y="152" fill="#5d6772">DOCKS</text>
        {/* north arrow */}
        <path d="M34 60 V26 M28 36 L34 24 L40 36" fill="none" stroke="#1b1f24" />
        <text x="34" y="78" textAnchor="middle">N</text>
        {/* cameras */}
        {cams.filter((c) => MOUNT[c.id]).map((c) => {
          const m = MOUNT[c.id];
          const on = c.id === sel;
          const lx = m.x > 520 ? m.x - 10 : m.x + 10;
          return (
            <a key={c.id} href={`/m/security?cam=${c.id}`} aria-label={`${c.id} ${c.label}`}>
              <path d="M0 0 L-12 -28 A30 30 0 0 1 12 -28 Z" transform={`translate(${m.x} ${m.y}) rotate(${m.look})`} fill={on ? "#b08a2e" : "#0b4a94"} opacity=".3" />
              <circle cx={m.x} cy={m.y} r="7" fill={on ? "#b08a2e" : "#0b4a94"} stroke="#fff" strokeWidth="1.5" />
              <text x={lx} y={m.y + 5} textAnchor={m.x > 520 ? "end" : "start"} fontWeight="bold" fill={on ? "#7a5c10" : "#0b4a94"}>{c.id.replace("CAM-", "")}</text>
            </a>
          );
        })}
      </svg>
    </div>
  );
}
