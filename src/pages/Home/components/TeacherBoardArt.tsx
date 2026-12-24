export function TeacherBoardArt({ lang }: { lang: "ar" | "en" }) {
  return (
    <svg
      className="teacher-board-art-svg"
      viewBox="0 0 500 300"
      width="100%"
      height="100%"
      aria-hidden="true"
    >
      <rect
        className="teacher-board-frame"
        x="45"
        y="35"
        width="410"
        height="225"
        rx="22"
        fill="var(--art-surface, #eef5f0)"
        stroke="var(--art-border, #cfe0d4)"
        strokeWidth="2"
      />
      <rect
        className="teacher-board-screen"
        x="70"
        y="60"
        width="360"
        height="160"
        rx="12"
        fill="var(--art-window, #f4f8f3)"
        stroke="var(--art-border, #cfe0d4)"
      />
      <g
        className="teacher-board-grid"
        stroke="var(--art-border, #cfe0d4)"
        strokeWidth="1"
        opacity=".55"
      >
        <path d="M90 100H410M90 140H410M90 180H410" />
        <path d="M130 75V205M190 75V205M250 75V205M310 75V205M370 75V205" />
      </g>
      <g className="teacher-board-geometry">
        <path
          d="M105 180L155 92L205 180Z"
          fill="var(--art-accent-soft, #d7ede3)"
          stroke="var(--art-accent, #24795e)"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path
          className="teacher-board-line"
          d="M105 180H205M155 92V180"
          stroke="var(--art-accent, #24795e)"
          strokeWidth="2"
          strokeDasharray="5 5"
        />
        <circle cx="155" cy="92" r="6" fill="var(--art-accent, #24795e)" />
      </g>
      <g className="teacher-board-formula">
        <rect
          x="275"
          y="88"
          width="130"
          height="60"
          rx="12"
          fill="var(--art-accent-soft, #d7ede3)"
          stroke="var(--art-accent, #24795e)"
          strokeWidth="1.5"
        />
        <text
          x="340"
          y="119"
          textAnchor="middle"
          fill="var(--art-accent, #24795e)"
          fontSize="17"
          fontWeight="800"
        >
          a² + b² = c²
        </text>
        <text
          x="340"
          y="139"
          textAnchor="middle"
          fill="var(--site-muted, #586f60)"
          fontSize="9"
        >
          {lang === "ar" ? "هندسة تفاعلية" : "GEOMETRY, MADE CLEAR"}
        </text>
      </g>
      <g className="teacher-board-tools">
        <circle cx="105" cy="235" r="8" fill="var(--art-accent, #24795e)" />
        <circle cx="135" cy="235" r="8" fill="var(--art-accent-soft, #d7ede3)" />
        <rect x="165" y="227" width="74" height="16" rx="8" fill="var(--art-accent-soft, #d7ede3)" />
        <path d="M365 235H425" stroke="var(--art-accent, #24795e)" strokeWidth="3" strokeLinecap="round" />
      </g>
      <g className="teacher-board-pen">
        <path
          d="M225 166L260 131L270 141L235 176Z"
          fill="var(--art-accent, #24795e)"
        />
        <path d="M225 166L235 176L220 181Z" fill="var(--site-ink, #243d31)" />
      </g>
      <text
        className="teacher-board-caption"
        x="250"
        y="282"
        textAnchor="middle"
        fill="var(--site-muted, #586f60)"
        fontSize="11"
      >
        {lang === "ar" ? "اشرح بوضوح · من غير زحمة" : "CLEAR LESSONS · WITHOUT THE CLUTTER"}
      </text>
    </svg>
  );
}
