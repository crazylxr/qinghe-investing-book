// Small ink illustrations use the same street as the book moves from one shop to a chain.
const ink = "#234f42",
  green = "#427461",
  gold = "#dda457",
  cream = "#fff7df"
function Tree({ x, y, k }: { x: number; y: number; k: number }) {
  return (
    <g transform={"translate(" + x + " " + y + ") scale(" + k + ")"}>
      <path
        fill="#9ab295"
        d="M-5-41C-39-22-49-56-35-69Q-39-90-24-91C-23-110 9-117 16-94Q37-95 31-74C55-51 29-28 7-40Z"
      />
      <path
        fill="#70977a"
        d="M-35-69Q-35-59-22-61L-24-52Q-2-68 11-58Q15-75 31-74C55-51 29-28 7-40L-7-41Q-45-26-35-69"
      />
      <g stroke={ink} strokeWidth="2" fill="none" strokeLinecap="round">
        <path d="M-3 0L0-89M-2-25L26-63M-1-38L-23-78M-15-62L-28-65M10-40L12-64M0-62L13-80" />
      </g>
      <path
        d="M-24-90l7 7m21-13 2-7m10 21 6-4m-48 35 8 4m-19-14 4 3"
        stroke="#d4ddaf"
        strokeWidth="3"
      />
    </g>
  )
}
function Hills({ city }: { city: boolean }) {
  return (
    <>
      <circle cx="347" cy="79" r="51" fill="#f6d9a0" />
      <path
        fill="#e6e6ce"
        d="M16 165L87 121Q117 91 151 116L203 140L315 114Q384 66 422 114L470 165Z"
      />
      <path
        fill="#d1ddc6"
        d="M1 168Q88 133 136 139T243 138Q289 123 318 112Q355 91 418 138L475 168Z"
      />
      {city && (
        <g fill="#a4baaa" stroke="#879f94" strokeWidth="1.1">
          {[
            [43, 64, 22],
            [71, 82, 28],
            [106, 119, 25],
            [139, 94, 52],
            [325, 96, 25],
            [363, 143, 34],
            [401, 86, 22],
          ].map(([x, h, w], i) => (
            <g key={i} transform={"translate(" + x + " " + (168 - h) + ")"}>
              <path
                d={"M0 0l" + w + " -7v" + (h + 6) + "H0Z"}
                fill={i % 2 ? "#d7dfcf" : "#bed0c1"}
              />
              <path d={"M" + w + " -7l9 5v" + (h + 1) + "h-9Z"} />
              {Array.from({ length: Math.floor((h - 10) / 7) }, (_, j) => (
                <path key={j} stroke="#f4f0df" d={"M4 " + (j * 7 + 5) + "h" + (w - 8)} />
              ))}
            </g>
          ))}
        </g>
      )}
      <g fill="none" stroke="#658171" strokeLinecap="round" strokeWidth="1.5">
        <path d="M149 40q6-2 9 3 2-6 8-6M121 57q5-2 8 2 2-4 6-5M119 26q4-1 7 3 0-4 5-5" />
      </g>
      <g stroke="#d7bd8c" fill="none" strokeLinecap="round">
        <path d="M167 71h-57M327 42h116M343 48h53M30 95h54M26 100h31" />
      </g>
      <path fill="#c3cdb6" d="M4 168h469q-14 6-138 7t-182-1Z" />
      <path
        stroke={ink}
        strokeWidth="1.3"
        strokeLinecap="round"
        d="M37 168h416m-314 5h113m29 3h70m-270-4h32m254-3h57"
      />
    </>
  )
}
function Shopfront() {
  return (
    <>
      <Tree x={387} y={168} k={1.05} />
      <Tree x={131} y={168} k={0.9} />
      <g stroke={ink} strokeWidth="1.6" strokeLinejoin="round" fill={cream}>
        <path d="M181 52L211 37H350L327 52V168H181Z" fill="#f8e7be" />
        <path d="M327 52L350 37V168H327Z" fill="#afbb92" />
        <path d="M170 49L202 33H363L333 49Z" fill={green} />
        <path d="M170 49H333V54H170Z" fill={ink} />
        <path d="M333 49L363 33V38L333 54Z" fill={ink} />
        <path d="M184 81h140v86H184Z" fill={green} />
        <path d="M194 87H269V145H194ZM276 88H315V167H276Z" fill="#f5cb82" />
        <path d="M296 97v69M194 140h74M194 128h74M277 146h38" />
        <path d="M205 92v16m25-16v16m25-16v16" />
        {[205, 230, 255].map((x) => (
          <g key={x}>
            <path d={"M" + (x - 5) + " 111q5-12 10 0Z"} fill={ink} />
            <circle cx={x} cy={113} r="2.6" fill="#ffffde" stroke="none" />
          </g>
        ))}
        <path d="M194 86h121v19l-121 8z" fill="#b2784160" stroke="none" />
        <path d="M191 136h80v6h-80z" fill={cream} />
        <path d="M202 136l-1-10h7l-1 10M217 136v-15h12v15M254 136v-13h8v13" fill="#eff1d4" />
        <path d="M192 146h77v18h-77zM281 151h10v11h-10zM301 151h10v11h-10z" fill={ink} />
        <path d="M285 102v10l-5 10h11l-6-10Z" fill="#fffbe5" />
        <path d="M307 139l5-9m-10 1 9-15m-28 11 4-5" stroke="#fcf0ca" />
        <path d="M337 103l8-6v40l-8 4Z" fill={gold} />
        <path d="M169 96L181 77H326L337 96V103H169Z" fill={ink} />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <path
            key={i}
            fill="#f9ebc4"
            stroke="none"
            d={"M" + (183 + 24 * i) + " 78h12l" + (-8 + 3 * i) + " 18v6h-14v-6Z"}
          />
        ))}
        <path d="M169 96h168" strokeWidth="1" />
        <rect x="206" y="55" width="94" height="20" rx="1" fill={ink} />
        <g transform="translate(173 52)">
          <path d="M8 6h-23v9m-4-9h4" fill="none" />
          <circle cx="-15" cy="27" r="13" />
          <path
            d="M-15 27q-8-3-7-9 8 0 7 9m1 0q0-7 8-7-1 6-8 7m-8 2h14q-7 11-14 0Z"
            fill={green}
            stroke="none"
          />
        </g>
        <path d="M152 168l6-28h20l5 28h-22l-3-28" fill={gold} />
        <path d="M161 144h14l3 19h-14Z" fill={ink} />
        <path d="M165 149h7m-6 4h7m-6 4h4" stroke={cream} strokeWidth="1" />
        <path d="M357 149h18l-3 18h-12Z" fill="#ca8755" />
        <path
          d="M366 149q-20-7-15-20 10 2 15 20 -6-29 5-33 7 13-5 33 7-21 16-18 0 10-16 18"
          fill={green}
        />
        <path d="M87 166v-17h47v17m-51-17h55v5H83zm3-6v-8h49v8z" fill="#cd9859" />
        <path d="M220 168v-21m19 21v-21m-22 0h25v4h-25z" fill={gold} />
      </g>
      <text
        x="253"
        y="70"
        style={{ font: "bold 14px var(--serif)", letterSpacing: "3px", textAnchor: "middle" }}
        fill={cream}
      >
        青禾茶铺
      </text>
      <Tree x={420} y={168} k={0.59} />
      <Tree x={61} y={168} k={0.54} />
    </>
  )
}
function Notebook() {
  return (
    <g stroke={ink} strokeWidth="2" strokeLinejoin="round" fill={cream}>
      <path d="M102 160l33-78h174l36 78z" fill={green} />
      <path d="M102 160h243v7H102z" fill={ink} />
      <path
        d="M111 156l28-77q58-24 85-2 30-24 84-4l28 83q-78-13-112 8-46-21-113-8Z"
        fill="#efe1b9"
      />
      <path d="M114 150l27-79q55-24 83 6 30-32 82-11l27 83q-69-17-109 11-35-22-110-10Z" />
      <path d="M224 77v83" />
      <g fill="none" stroke="#acb297" strokeWidth="1.65">
        {Array.from({ length: 6 }, (_, i) => (
          <path
            key={i}
            d={"M" + (148 - i * 3.1) + " " + (82 + 10 * i) + "q42-12 " + (62 + 3 * i) + " 1"}
          />
        ))}
        <path d="M242 127l54-1M240 135l70-1" />
      </g>
      <path d="M246 116l-2-15h10l2 15zm17-1-5-32h11l5 32zm17 0-7-24h11l7 24" fill={gold} />
      <path d="M367 109q43 1 22 29l-25 7" fill="none" strokeWidth="6" />
      <path d="M305 97q4 68 36 68t36-68Z" fill={green} />
      <ellipse cx="341" cy="97" rx="36" ry="9" />
      <ellipse cx="341" cy="99" rx="29" ry="5" fill="#c98242" />
      <path d="M331 82q6-11-1-21t4-18m14 35q7-7 0-15t2-15" fill="none" stroke="#b1aa88" />
      <path d="M340 140q-23-4-17-18 13-3 17 18m2 0q-4-19 14-24 5 15-14 24" fill={cream} />
      <path d="M66 165l14-23 89-70 10 11-91 71z" fill={gold} />
      <path d="M80 142l8 12-22 11ZM159 80l9-7 11 10-11 9Z" />
    </g>
  )
}
export function Artwork({ page }: { page: "shop" | "valuation" | "memo" }) {
  return (
    <svg class="hero-art" aria-hidden="true" viewBox="0 0 480 188">
      <Hills city={page === "valuation"} />
      {page === "memo" ? <Notebook /> : <Shopfront />}
    </svg>
  )
}
