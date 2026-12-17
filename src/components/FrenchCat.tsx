import type { FrenchPose } from "./catPoses";

const ink = "#080f32";
const red = "#ff2438";

type Pose = FrenchPose | "portrait";

const headPosition = {
  portrait: undefined,
  greeting: undefined,
  baguette: "translate(32 0)",
  thanks: "translate(0 51)",
  lounge: "translate(-34 108) scale(.78)",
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
            d="M170 253C151 310 203 334 292 310Q312 341 350 331Q348 313 332 303Q370 309 387 281Q349 258 310 272Z"
          />
        )}
        <path
          d={`M94 157Q83 101 96 42Q100 21 119 30L188 76Q242 61 310 87L365 50Q384 38 387 61Q393 109 383 152Q383 191 410 182Q405 199 390 204L406 208Q396 225 376 226C327 315 156 309 116 226${pose === "greeting" ? "Q96 204 94 157" : "Q96 225 86 208L102 204Q78 193 81 159"}Z`}
        />
        <path
          fill="#ffb7aa"
          stroke="none"
          d="M105 90L111 45L147 69ZM339 96L370 72L369 124Z"
        />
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
            d="M69 166C46 133 98 57 186 40L177 23Q184 15 198 18L205 36C276 19 348 36 343 78Q342 87 311 94C219 114 151 137 90 174Q76 183 69 166Z"
          />
          {pose === "greeting" && (
            <g>
              <path d="M52 204C27 159 85 115 109 142Q124 158 102 173Q93 180 96 194" />
              <path
                d="M95 135Q105 140 105 151M77 139Q86 143 87 152"
                strokeWidth="6"
                fill="none"
              />
            </g>
          )}
        </g>
      </g>
      {pose === "lounge" && (
        <g>
          <path d="M116 385C151 473 43 480 48 397L52 348C-6 325 49 267 91 307Q104 317 108 348L116 385Z" />
          <path
            d="M33 311Q43 306 50 313M31 326Q42 319 51 327"
            strokeWidth="6"
            fill="none"
          />
        </g>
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
      <circle cx="198" cy="168" r="5" fill="white" stroke="none" />
      <path d="M286 181Q307 155 331 175" fill="none" />
    </>
  );
}

function StandingBody() {
  return (
    <>
      <path d="M329 437Q442 405 437 358C409 377 387 339 416 322C484 283 511 429 339 468Z" />
      <path d="M177 469L181 523C143 538 154 565 192 564H220Q240 564 240 546V475M323 469L319 523C357 538 346 565 308 564H280Q260 564 260 546V475" />
      <path
        d="M180 562Q176 551 183 545M199 563Q195 552 202 546M320 562Q324 551 317 545M301 563Q305 552 298 546"
        fill="none"
        strokeWidth="6"
      />
      <path
        className="salute-arm"
        d="M200 359Q78 291 52 204L56 166H82L96 194Q119 253 211 283"
      />
      <Dress />
      <path d="M328 299C405 337 385 397 354 416C319 438 294 385 331 374Q345 370 344 361Q341 344 310 322Z" />
      <path d="M318 410L326 402M332 418L339 409" strokeWidth="6" />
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
      <path d="M197 346Q186 373 196 502C155 557 245 572 250 534C255 572 345 557 304 502Q314 373 303 346M250 534V403" />
      <path d="M135 453Q95 513 144 520C188 522 187 571 141 565C48 553 52 489 135 453Z" />
      <path
        fill="none"
        d="M203 548Q199 537 205 531M223 551Q219 540 225 534M277 551Q281 540 275 534M297 548Q301 537 295 531"
        strokeWidth="6"
      />
    </>
  );
}

function WalkingBody() {
  return (
    <>
      <path d="M146 441Q80 451 80 382C80 338 25 345 29 387Q40 493 146 484Z" />
      <path d="M192 427L94 509Q70 536 133 562Q156 571 156 537L254 474M228 474L333 559Q352 571 389 525C408 501 380 492 356 508L286 421" />
      <path
        d="M109 549L120 537M124 557L134 545M382 532L370 524M369 545L357 537"
        strokeWidth="6"
      />
      <path d="M312 287Q394 271 419 344L373 381L313 356Z" />
      <g transform="rotate(8 250 324)">
        <Dress />
      </g>
      <path
        className="scarf-ends"
        fill={red}
        d="M200 297Q120 228 68 264L121 286Q77 287 59 321Q117 342 200 297Z"
      />
      <path
        fill="#ffbe38"
        d="M249 411C271 364 387 245 430 274C483 316 315 445 282 449Q229 454 249 411Z"
      />
      <path
        strokeWidth="8"
        d="M397 286L412 302M355 309L370 325M319 343L335 358"
      />
      <path d="M196 296C151 393 233 451 301 396C327 371 299 340 269 363Q234 388 242 310M403 324C383 325 353 354 371 380C396 415 452 354 421 329Q414 323 403 324Z" />
      <path
        d="M303 362L294 369M310 377L299 382M371 350L384 355M368 365L381 370"
        strokeWidth="6"
      />
      <path fill={red} d="M192 249Q175 299 208 308Q321 336 359 262L310 245Z" />
      <circle cx="193" cy="293" r="18" fill={red} />
    </>
  );
}

function LoungingBody() {
  return (
    <>
      <path
        className="curled-tail"
        d="M371 356C440 296 344 235 381 171C414 114 501 161 460 202C437 220 433 173 414 196C396 222 483 313 396 382Z"
      />
      <path d="M334 359Q407 342 436 394C494 387 510 453 442 451H322Z" />
      <path
        d="M465 448Q471 435 462 426M446 450Q452 437 443 428"
        fill="none"
        strokeWidth="6"
      />
      <path d="M162 339C265 329 366 237 392 398Q402 449 358 452H177Z" />
      <path
        fill={ink}
        stroke="none"
        d="M195 328Q225 380 214 452H254Q264 376 235 318ZM264 310Q296 370 286 452H315Q327 358 294 303ZM322 303Q359 366 345 452L374 447Q386 380 351 313Z"
      />
      <path d="M90 334H201Q267 369 228 431Q219 453 187 452H101Z" />
      <path d="M117 385Q155 381 186 393C222 407 209 452 174 452H101" />
      <path
        fill="none"
        d="M161 451Q157 438 165 428M181 451Q177 438 185 428"
        strokeWidth="7"
      />
    </>
  );
}
