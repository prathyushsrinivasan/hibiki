import { useId } from "react";
import type { LearningLanguage } from "../languages";
import cat from "../festival-cat.png";
import JapaneseCat from "./JapaneseCat";
import { isJapanesePose, type CatPose } from "./catPoses";
import FrenchCat from "./FrenchCat";

export function CatPortrait({ language }: { language: LearningLanguage }) {
  if (language === "ja") return <JapaneseCat pose="bow" />;
  return language === "fr" ? (
    <FrenchCat pose="portrait" />
  ) : (
    <Calico portrait />
  );
}

export function CatArt({ pose }: { pose: CatPose }) {
  return isJapanesePose(pose) ? (
    <JapaneseCat pose={pose} />
  ) : (
    <FrenchCat pose={pose} />
  );
}

// Mandarin retains the original calico and its matching portrait.
export function Calico({ portrait = false }: { portrait?: boolean }) {
  const id = useId();
  const drawing = <image href={cat} width="1216" height="1293" />;
  if (portrait)
    return (
      <svg
        aria-hidden="true"
        className="cat-art calico"
        viewBox="90 15 1045 655"
      >
        <clipPath id={id}>
          <path d="M318 323Q267 269 323 212L354 24H868L1125 119V404H878Q880 437 862 471C797 608 671 661 534 629C365 590 248 469 318 323Z" />
        </clipPath>
        <g clipPath={`url(#${id})`}>{drawing}</g>
        <path
          d="M870 394Q881 433 858 477C797 608 671 661 534 629C365 590 248 469 318 323"
          stroke="#060d2c"
          strokeWidth="23"
          fill="none"
        />
        <path
          d="M193 105l64 94m-128-2 91 54m-116 53 98 3"
          fill="none"
          stroke="var(--burst, #ffe449)"
          strokeWidth="47"
          transform="translate(47 0) rotate(-9 246 190)"
        />
      </svg>
    );
  return (
    <img
      className="cat-art calico"
      src={cat}
      alt=""
      width="1216"
      height="1293"
    />
  );
}

export function Books() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 96 68"
      stroke="#080f32"
      strokeWidth="3.5"
      strokeLinejoin="round"
      fill="white"
    >
      <path
        d="M9 36L64 31L89 42Q83 51 90 56L44 66L9 58Q-1 55 9 36Z"
        fill="#ff8577"
      />
      <path d="M44 50L89 42Q83 50 90 56L44 66Q36 59 44 50Z" />
      <path
        d="M16 16L65 12L85 27Q80 33 85 42L48 50L14 43Q6 31 16 16Z"
        fill="#1542ec"
      />
      <path d="M16 16L57 4L94 13L49 27Z" fill="#3765ff" />
      <path d="M49 27L94 13Q87 24 93 31L46 45Q40 37 49 27Z" />
    </svg>
  );
}
