import { useId, type ReactNode } from "react";
import type { JapanesePose } from "./catPoses";

const ink = "#080f32";
const orange = "#ff9910";
const charcoal = "#343342";
const red = "#ff2438";
const blue = "#1542ec";
const wood = "#ffb838";
const wave =
  "M-52 0a52 52 0 0 1 104 0M-34 0a34 34 0 0 1 68 0M-16 0a16 16 0 0 1 32 0";

const head = {
  bow: "translate(264 298)",
  calligraphy: "translate(228 200) rotate(-5) scale(.96)",
  star: "translate(250 353) rotate(6) scale(.91)",
  taiko: "translate(264 204) rotate(13) scale(.94)",
};

export default function JapaneseCat({ pose }: { pose: JapanesePose }) {
  const id = useId();
  const waves = `url(#${id})`;
  return (
    <svg
      aria-hidden="true"
      className="cat-art japanese-cat"
      data-pose={pose}
      viewBox="-10 -10 620 620"
      fill="white"
      stroke={ink}
      strokeWidth="12"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <defs>
        <pattern id={id} patternUnits="userSpaceOnUse" width="104" height="64">
          <rect width="104" height="64" fill={blue} stroke="none" />
          <g fill={blue} stroke="white" strokeWidth="7">
            <path d={wave} transform="translate(0 32)" />
            <path d={wave} transform="translate(104 32)" />
            <path d={wave} transform="translate(52 64)" />
            <path d={wave} transform="translate(0 96)" />
            <path d={wave} transform="translate(104 96)" />
          </g>
        </pattern>
      </defs>
      {pose === "bow" && <Bow waves={waves} />}
      {pose === "calligraphy" && <Calligraphy waves={waves} />}
      {pose === "star" && <Star waves={waves} />}
      {pose === "taiko" && <Taiko waves={waves} />}
      <Head pose={pose} />
      {pose === "calligraphy" && <Brush />}
      {pose === "taiko" && <Drum />}
    </svg>
  );
}

// Keep markings inside the silhouette and paint its outline last.
function MarkedShape({
  d,
  fill = "white",
  children,
}: {
  d: string;
  fill?: string;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <>
      <clipPath id={id}>
        <path d={d} />
      </clipPath>
      <path d={d} fill={fill} stroke="none" />
      <g clipPath={`url(#${id})`} stroke="none">
        {children}
      </g>
      <path d={d} fill="none" />
    </>
  );
}

function Head({ pose }: { pose: JapanesePose }) {
  return (
    <g transform={head[pose]}>
      <MarkedShape d="M-144 -46C-146 -90 -129 -174 -97 -174Q-55 -174 -15 -136Q0 -139 15 -136Q62 -181 99 -174Q135 -168 143 -46C165 62 101 128 0 128C-97 128 -163 68 -144 -46Z">
        <path
          stroke="none"
          fill={charcoal}
          d="M-120 -180H-31Q14 -132 -14 -57H-51Q-68 -138 -109 -169Z"
        />
        <path
          stroke="none"
          fill={orange}
          d="M13 -137L36 -187H164V18C65 66 -13 -23 13 -137Z"
        />
      </MarkedShape>
      <Headband />
      {pose === "bow" && (
        <path d="M-99 37Q-73 64 -39 44M39 44Q73 64 99 37" fill="none" />
      )}
      {(pose === "star" || pose === "calligraphy") && (
        <g fill={ink}>
          <path d="M-98 5L-33 42M33 42L98 5" />
          <ellipse cx="-53" cy="51" rx="15" ry="19" stroke="none" />
          <ellipse cx="53" cy="51" rx="15" ry="19" stroke="none" />
          <path d="M-49 45h.1M57 45h.1" stroke="white" strokeWidth="9" />
        </g>
      )}
      {pose === "taiko" && (
        <path d="M-91 23Q-68 -7 -34 17M34 17Q68 -7 91 23" fill="none" />
      )}
      <g strokeWidth="8" fill="none">
        {pose === "taiko" ? (
          <path
            fill="#ff8188"
            d="M0 38Q-9 54 -35 48C-29 130 29 130 35 48Q9 54 0 38Z"
          />
        ) : (
          <path d="M-30 88Q-11 103 0 76Q11 103 30 88" />
        )}
        <path d="M-111 63L-86 68M-99 84L-80 81M111 63L86 68M99 84L80 81" />
      </g>
      <path
        transform={pose === "taiko" ? "translate(0 -39)" : undefined}
        fill={ink}
        stroke="none"
        d="M-11 73C-12 64 12 64 11 73Q10 80 0 82Q-10 80 -11 73Z"
      />
    </g>
  );
}

function Headband() {
  return (
    <g>
      <MarkedShape d="M125 -58C163 -144 192 -146 207 -104Q212 -92 194 -86L149 -64C223 -73 235 -65 210 -26Q200 -9 135 -46Z">
        <path
          fill={red}
          d="M147 -112L163 -132Q194 -120 186 -80L162 -71Q173 -101 147 -112ZM171 -75H195Q198 -36 175 -20L152 -32Q176 -47 171 -75Z"
        />
      </MarkedShape>
      <MarkedShape d="M-151 -8C-184 -117 123 -136 143 -54L134 -20C54 -55 -99 -42 -142 2Q-148 7 -151 -8Z">
        <path
          fill={red}
          stroke="none"
          d="M-164 8Q-156 -52 -105 -88L-68 -90Q-121 -45 -125 -10ZM-94 -22Q-83 -62 -43 -100L-14 -104Q-57 -64 -68 -28ZM-36 -31Q-22 -71 12 -102L41 -102Q4 -68 -11 -31ZM22 -31Q39 -69 75 -97L104 -91Q65 -64 46 -29ZM78 -27Q95 -59 125 -77L145 -65Q115 -46 102 -21Z"
        />
      </MarkedShape>
      <circle cx="134" cy="-47" r="20" />
    </g>
  );
}

function Rays({ position, color = red }: { position: string; color?: string }) {
  return (
    <g transform={position}>
      <path
        className="cat-accent"
        fill={color}
        stroke={color}
        strokeWidth="7"
        d="M-7 0L-12 -63H12L7 0ZM-38 6L-78 -38L-57 -52L-27 -1ZM38 6L78 -38L57 -52L27 -1Z"
      />
    </g>
  );
}

function Bow({ waves }: { waves: string }) {
  return (
    <>
      <Rays position="translate(265 96)" />
      <MarkedShape
        fill={orange}
        d="M388 447Q430 439 438 396C445 347 513 353 511 410Q507 487 381 515Z"
      >
        <path
          fill={charcoal}
          stroke="none"
          d="M418 408V340H530V466Q474 398 418 408Z"
        />
      </MarkedShape>
      <path d="M128 480Q129 548 209 535H319Q399 548 400 480Z" />
      <path
        fill={waves}
        d="M181 351Q128 362 99 488Q161 523 264 502Q367 523 429 488Q400 362 347 351Z"
      />
      <path d="M212 408H316L264 510Z" />
      <path d="M184 474Q186 550 231 547Q280 548 253 476ZM344 474Q342 550 297 547Q248 548 275 476Z" />
      <path
        fill="none"
        strokeWidth="7"
        d="M218 545L214 530M238 546L235 530M310 545L314 530M290 546L293 530"
      />
      <path
        fill={blue}
        d="M148 365Q154 447 183 493Q215 474 255 483L228 391ZM380 365Q374 447 345 493Q313 474 273 483L300 391Z"
      />
    </>
  );
}
function Calligraphy({ waves }: { waves: string }) {
  return (
    <>
      <MarkedShape
        fill={orange}
        d="M398 337Q462 319 462 268C462 213 543 220 541 288Q541 372 412 394Z"
      >
        <path
          fill={charcoal}
          stroke="none"
          d="M455 275V210H558V344Q515 272 455 275Z"
        />
        <path
          stroke="white"
          strokeWidth="32"
          d="M430 314Q468 339 476 389"
          fill="none"
        />
      </MarkedShape>
      <MarkedShape d="M161 328Q98 337 70 423C26 444 44 482 88 478Q133 480 147 447Q260 395 379 440Q405 486 454 476C501 468 485 435 462 423Q465 366 399 324Z">
        <path
          fill={orange}
          d="M79 368Q128 451 175 377L120 337ZM369 382Q415 489 464 391L416 346Z"
        />
      </MarkedShape>
      <path
        strokeWidth="7"
        fill="none"
        d="M78 475Q75 465 83 457M99 477Q96 466 104 458M446 475Q449 464 441 456M425 476Q428 465 420 457"
      />
      <path
        fill={waves}
        d="M217 268Q137 280 94 349Q130 388 216 405L248 362L347 425Q412 422 460 384Q422 308 333 274Z"
      />
      <path d="M202 284L220 405Q279 421 345 424L331 282Z" />
      <path
        fill={blue}
        d="M157 289Q174 358 218 390Q231 347 270 316L221 278ZM268 279L319 422L358 424L310 276Z"
      />
      <path fill={blue} d="M341 280Q427 228 439 292C448 348 375 375 341 328Z" />
    </>
  );
}

function Brush() {
  return (
    <>
      <path fill={wood} d="M225 429L411 190C431 164 473 194 454 218L277 463Z" />
      <path fill={ink} d="M228 425L242 407Q275 410 292 439L276 461Z" />
      <MarkedShape d="M148 542C213 527 190 389 266 427C339 464 240 545 148 542Z">
        <path
          fill={ink}
          d="M137 457Q221 449 204 501Q234 477 226 505Q260 480 246 511L200 559H137Z"
        />
      </MarkedShape>
      <path
        stroke="none"
        fill={ink}
        d="M149 513C63 503 42 574 185 564L203 542C89 548 123 520 149 513Z"
      />
      <path
        className="cat-accent"
        fill={ink}
        stroke="none"
        d="M172 541Q402 542 537 492L468 524L551 500Q438 555 172 564Z"
      />
      <path d="M208 362Q228 294 279 315C355 352 296 422 208 362ZM403 324C344 328 341 262 385 257C426 252 426 298 403 324Z" />
      <path
        d="M299 369L288 357M286 381L275 369M361 278Q370 274 377 278M361 297Q369 292 377 296"
        fill="none"
        strokeWidth="7"
      />
    </>
  );
}

function Star({ waves }: { waves: string }) {
  return (
    <>
      <MarkedShape
        fill={orange}
        d="M431 255Q482 195 431 139C392 80 474 48 508 113Q547 180 502 279Z"
      >
        <path
          fill={charcoal}
          stroke="none"
          d="M420 168V50H534V175Q480 119 420 168Z"
        />
        <path
          fill="white"
          stroke="none"
          d="M433 207Q491 168 542 217L508 247L430 236Z"
        />
      </MarkedShape>
      <path d="M259 454L134 518C60 535 65 416 155 421Z" />
      <g fill="#ff8188" stroke="none">
        <circle cx="112" cy="457" r="7" />
        <circle cx="127" cy="443" r="7" />
        <circle cx="147" cy="449" r="7" />
        <ellipse cx="137" cy="473" rx="14" ry="12" />
      </g>
      <path d="M408 414L427 463C384 509 459 532 475 482L494 407Z" />
      <path
        d="M429 504Q426 494 432 486M449 504Q446 495 452 487"
        fill="none"
        strokeWidth="7"
      />
      <path
        fill={waves}
        d="M280 323C393 151 556 211 556 369L400 473L303 430Z"
      />
      <MarkedShape d="M500 451C427 436 444 318 556 369Q547 411 561 441C598 518 464 514 500 451Z">
        <path fill={orange} d="M490 338Q488 425 570 406V338Z" />
      </MarkedShape>
      <path d="M281 433C225 513 277 550 402 491L374 428Z" />
      <path
        fill="none"
        strokeWidth="7"
        d="M287 516Q282 501 290 492M310 518Q305 503 313 494M511 494Q506 484 512 474M531 496Q526 486 532 477"
      />
      <path fill={blue} d="M295 428Q373 437 405 494Q448 447 424 381L356 315Z" />
      <Rays
        position="translate(74 423) rotate(-40) scale(.63)"
        color="#ffad00"
      />
      <path
        fill="#ffe449"
        strokeWidth="10"
        d="M66 440L81 468L112 473L90 496L95 528L66 513L37 528L42 496L20 473L51 468Z"
      />
    </>
  );
}

function Taiko({ waves }: { waves: string }) {
  return (
    <>
      <MarkedShape
        fill={orange}
        d="M121 444C-36 431 11 266 76 318Q96 334 82 364Q76 387 135 393Z"
      >
        <path
          fill={charcoal}
          stroke="none"
          d="M6 393V290H102V364Q46 345 6 393Z"
        />
      </MarkedShape>
      <MarkedShape d="M134 339L60 471C8 491 33 551 105 526Q135 516 142 494Q232 459 280 490C243 540 380 547 354 493L325 382L287 297Z">
        <path
          fill={orange}
          d="M73 421Q140 500 173 423L109 394ZM266 408Q290 469 360 453L333 404Z"
        />
      </MarkedShape>
      <path
        fill="none"
        strokeWidth="7"
        d="M58 526Q55 516 63 508M79 529Q76 519 84 511M330 527Q333 517 325 509M309 528Q312 518 304 510"
      />
      <path fill="none" d="M183 367Q225 387 280 382" />
      <path
        fill={waves}
        d="M185 246Q119 327 81 411L204 439L231 295ZM284 281Q250 341 266 441L366 402L321 297Z"
      />
      <path
        fill={blue}
        d="M171 324Q119 347 75 292L135 220L213 266L201 313M232 284L204 439L181 434L201 299ZM302 304Q370 291 393 350L352 380L303 364Z"
      />
      <path d="M81 290L39 215L88 189L135 242Q120 273 81 290Z" />
      <path
        fill={wood}
        d="M45 246C37 263 7 253 14 231L78 84C87 62 120 74 110 97Z"
      />
      <path d="M82 215C50 276 -14 215 37 177Q59 163 79 181Q95 195 82 215Z" />
      <path d="M80 219L68 208M64 231L53 220" strokeWidth="7" />
    </>
  );
}

function Drum() {
  return (
    <>
      <g transform="translate(451 372) rotate(-22) scale(.88)">
        <path fill="#fff2cb" d="M-109 0V129C-109 200 109 200 109 129V0Z" />
        <path
          fill={red}
          d="M-109 25C-109 95 109 95 109 25V111C109 181 -109 181 -109 111Z"
        />
        <ellipse rx="109" ry="52" fill="#fff2cb" />
        <path
          d="M-90 43C-49 72 49 72 90 43"
          pathLength="8.01"
          fill="none"
          strokeWidth="9"
          strokeDasharray=".01 .99"
        />
      </g>
      <path fill={wood} d="M321 328L457 354C481 359 474 391 451 387L315 361Z" />
      <path d="M321 318C355 304 400 343 365 371Q351 384 308 363Q303 331 321 318Z" />
      <path d="M373 357L363 348M359 373L349 362" strokeWidth="7" />
      <path
        fill={wood}
        d="M399 494L376 551H414L435 498ZM504 470L533 551H571L534 452Z"
      />
      <Rays position="translate(502 291) rotate(16) scale(.62)" />
    </>
  );
}
