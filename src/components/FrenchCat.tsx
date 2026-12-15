const ink = "#080f32";
const red = "#ff2438";

export const frenchPoses = [
  "greeting",
  "baguette",
  "thanks",
  "lounge",
] as const;
export type FrenchPose = (typeof frenchPoses)[number];

export const poseDescription = {
  greeting: "The cat winks and tips its beret.",
  baguette: "The cat strolls by with a baguette.",
  thanks: "The cat sits with a little red heart overhead.",
  lounge: "The cat rests its chin on one paw.",
};

export function dailyFrenchPose({
  practiced,
  goal,
}: {
  practiced: number;
  goal: number;
}): FrenchPose {
  if (practiced === 0) return "greeting";
  if (practiced < goal / 2) return "baguette";
  if (practiced < goal) return "thanks";
  return "lounge";
}

type Pose = FrenchPose | "portrait";

const headPosition = {
  portrait: undefined,
  greeting: undefined,
  baguette: "translate(32 0)",
  thanks: "translate(0 51)",
  lounge: "translate(-41 108) scale(.78)",
};

// Keep the hat and paw together so the greeting can tip the beret while
// the cat's head and feet stay still.
export default function FrenchCat({ pose }: { pose: Pose }) {
  return (
    <svg
      aria-hidden="true"
      className="cat-art french-cat"
      data-pose={pose}
      viewBox={pose === "portrait" ? "38 0 424 345" : "0 0 500 580"}
      fill="#fffaf0"
      stroke={ink}
      strokeWidth="10"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {pose === "greeting" && <StandingBody />}
      {pose === "thanks" && <SeatedBody />}
      {pose === "baguette" && <WalkingBody />}
      {pose === "lounge" && <LoungingBody />}
      <g transform={headPosition[pose]}>
        {pose !== "baguette" && (
          <path
            fill={red}
            d="M170 253C151 310 203 334 292 310Q312 345 352 335Q350 315 332 303Q370 309 387 281Q349 258 310 272Z"
          />
        )}
        <path d="M108 173Q81 137 102 59Q107 38 124 45L188 80Q242 61 310 87L365 50Q384 38 387 61Q393 109 383 152Q383 191 410 182Q405 199 390 204L406 208Q396 225 376 226C327 315 156 309 116 226Q96 225 86 208L102 204Q87 198 82 181Q96 188 108 173Z" />
        <Eyes pose={pose} />
        <g transform={pose === "baguette" ? "translate(42 -13)" : undefined}>
          <path
            fill={ink}
            stroke="none"
            d="M239 196C239 190 261 190 261 196Q260 201 250 207Q240 201 239 196Z"
          />
          <path
            d="M222 211C210 198 199 220 220 222Q237 224 250 209Q263 224 280 222C301 220 290 198 278 211M241 230Q250 238 259 230"
            fill="none"
            strokeWidth="6"
          />
        </g>
        {pose !== "baguette" && <circle cx="298" cy="294" r="18" fill={red} />}
        <g className="beret">
          <path
            fill={ink}
            d="M69 166C46 133 98 57 186 40L177 23Q184 15 198 18L205 36C276 19 348 36 343 78Q342 87 311 94C219 114 151 137 96 172Q78 185 69 166Z"
          />
          {pose === "greeting" && (
            <path d="M80 205C40 209 41 157 77 144Q103 134 111 154Q114 169 95 174Q85 178 93 193" />
          )}
        </g>
      </g>
      {pose === "lounge" && (
        <path d="M130 404C133 469 47 466 52 390L57 348C-12 316 85 261 98 330L109 395" />
      )}
    </svg>
  );
}

function Eyes({ pose }: { pose: Pose }) {
  if (pose === "thanks")
    return (
      <path d="M171 173Q194 194 214 174M286 174Q306 194 329 173" fill="none" />
    );
  if (pose === "baguette")
    return (
      <g fill={ink} stroke="none">
        <ellipse cx="236" cy="163" rx="18" ry="23" />
        <ellipse cx="342" cy="151" rx="16" ry="22" />
        <circle cx="242" cy="154" r="5" fill="white" />
        <circle cx="347" cy="143" r="5" fill="white" />
      </g>
    );
  if (pose === "lounge")
    return (
      <g fill={ink}>
        <path d="M160 171L221 166M279 166L340 161" />
        <path
          stroke="none"
          d="M174 170C167 206 215 204 209 167ZM293 165C286 201 334 199 328 162Z"
        />
      </g>
    );
  return (
    <>
      <ellipse cx="192" cy="177" rx="18" ry="23" fill={ink} stroke="none" />
      <path d="M286 181Q307 155 331 175" fill="none" />
    </>
  );
}

function StandingBody() {
  return (
    <>
      <path d="M329 437Q425 406 415 359C398 377 372 352 392 331C456 281 496 433 339 468Z" />
      <path d="M177 469L185 528C139 557 208 574 243 555L247 475M323 469L315 528C361 557 292 574 257 555L253 475" />
      <path
        className="salute-arm"
        d="M200 359Q68 286 54 190L103 189Q124 253 211 267"
      />
      <path d="M317 303Q396 337 340 406L308 385Z" />
      <Dress />
    </>
  );
}

function Dress() {
  return (
    <>
      <path d="M193 284L109 467Q237 522 391 467L306 284Z" />
      <path
        fill={ink}
        stroke="none"
        d="M177 318Q250 343 323 318L334 343Q250 371 166 343ZM153 368Q250 402 347 368L359 394Q250 430 141 394ZM130 420Q250 461 370 420L382 446Q250 490 118 446Z"
      />
    </>
  );
}

function SeatedBody() {
  return (
    <>
      <path
        className="cat-heart"
        fill={red}
        stroke="none"
        d="M250 61C184 22 234 -10 250 16C266 -10 316 22 250 61Z"
      />
      <path d="M183 314Q170 385 132 457Q83 555 205 544H317Q417 551 371 459Q331 393 316 318Z" />
      <path
        fill={ink}
        stroke="none"
        d="M169 365Q250 407 331 365L342 388Q250 434 158 388ZM151 411Q250 462 349 411L362 439Q250 490 138 439ZM127 459Q250 515 373 459L383 485Q250 548 117 485Z"
      />
      <path d="M193 346Q183 373 210 509C179 554 249 558 250 535C251 558 321 554 290 509Q317 373 307 346M250 535V422" />
      <path d="M138 445Q109 487 188 510C292 519 252 575 190 563C83 552 59 486 138 445Z" />
      <path
        d="M269 550Q263 542 269 536M285 548Q279 540 285 534"
        strokeWidth="6"
      />
    </>
  );
}

function WalkingBody() {
  return (
    <>
      <path d="M146 451Q81 458 76 389C74 345 25 365 34 394Q45 411 57 395Q59 497 146 487Z" />
      <path d="M192 427L94 509Q70 536 133 562Q156 571 156 537L254 474M228 474L333 559Q352 571 389 525C408 501 380 492 356 508L286 421" />
      <g transform="rotate(8 250 324)">
        <Dress />
      </g>
      <path
        className="scarf-ends"
        fill={red}
        d="M200 297Q120 228 68 264L121 286Q77 287 59 321Q117 342 200 297Z"
      />
      <path fill={red} d="M178 249Q155 296 208 308Q321 336 359 262L310 245Z" />
      <circle cx="193" cy="293" r="18" fill={red} />
      <path
        fill="#ffbe38"
        d="M249 411C271 364 387 245 430 274C483 316 315 445 282 449Q229 454 249 411Z"
      />
      <path
        strokeWidth="8"
        d="M397 284L414 302M356 307L376 328M319 341L339 359"
      />
      <path d="M207 329C163 396 248 442 301 396C327 371 299 340 269 363Q242 381 245 352M373 361C360 399 412 421 430 363C439 320 389 322 373 361Z" />
    </>
  );
}

function LoungingBody() {
  return (
    <>
      <path
        className="curled-tail"
        d="M371 356C440 296 354 238 394 171C430 110 515 168 475 204C450 219 453 171 427 196C410 223 483 313 396 382Z"
      />
      <path d="M334 359Q407 342 436 394C494 387 510 453 442 451H322Z" />
      <path d="M162 339C265 329 366 237 392 398Q402 449 358 452H177Z" />
      <path
        fill={ink}
        stroke="none"
        d="M207 328Q236 380 226 452H254Q264 376 235 318ZM264 310Q296 370 286 452H315Q327 358 294 303ZM322 303Q359 366 345 452L374 447Q386 380 351 313Z"
      />
      <path d="M210 335Q267 369 228 431Q219 453 187 452H101Q74 414 126 400Q152 387 178 397" />
      <path
        d="M121 451Q114 438 123 426M144 451Q137 438 146 426"
        strokeWidth="7"
      />
    </>
  );
}
