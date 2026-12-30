import { useId } from "react";
import { svgSafeId } from "./svg-id";

export function MountainArt() {
  const reactId = useId();
  const fade = svgSafeId(reactId, "ascent-fade");
  const mist = svgSafeId(reactId, "ascent-mist");
  const rock = svgSafeId(reactId, "ascent-rock");
  const pine = svgSafeId(reactId, "ascent-pine");

  return (
    <svg
      viewBox="0 0 400 245"
      preserveAspectRatio="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={fade}>
          <stop stopColor="white" stopOpacity="0" />
          <stop offset=".32" stopColor="white" />
        </linearGradient>
        <mask id={mist}>
          <rect width="400" height="245" fill={`url(#${fade})`} />
        </mask>
        <linearGradient id={rock} x2=".3" y2="1">
          <stop stopColor="#338f85" />
          <stop offset="1" stopColor="#10535a" />
        </linearGradient>
        <path id={pine} d="M0 0l-4 12h2l-5 10h3l-5 11H9L4 22h3l-5-10h2Z" />
      </defs>
      <g mask={`url(#${mist})`}>
        <circle cx="269" cy="94" r="73" fill="#ffffdf" opacity=".8" />
        <path
          fill="#f3fffa"
          d="M60 86h109l-19-4q-5-11-18-8-20-26-44 4zM316 55h91l-21-5q-15-23-44-2z"
        />
        <path
          fill="#a5dcd2"
          d="M0 167L86 98l28 22 37-31 45 39 40-28 79 9 53-31 40 31v151H0Z"
        />
        <path
          fill="#79c5b4"
          d="M0 191l123-64 32 22 58-62 15 13 44-49 57 74 40-24 47 40v110H0Z"
        />
        <path
          fill={`url(#${rock})`}
          d="M272 51l19 58 13 17-11-6 33 60 72 8 7-51-36-36-40 24z"
        />
        <path
          fill="#f4fff8"
          d="M227 101l45-50 37 48-21-12 5 15-22-22-10 15-1-10-19 20 8-18z"
        />
        <path
          fill="#419e90"
          d="M0 211l75-35 45 10 92-79 14 29 47 42 46 2 89-49v129H0Z"
        />
        <path
          fill="#206e6b"
          d="M102 245l110-138-11 47 18-21 7 3 47 42 39-16 96 24v68z"
        />
        <path
          fill="#114751"
          d="M0 245l113-44 68 13 86-27 56 7 82-39v99z"
        />
        <path
          d="M61 242Q214 214 170 188T221 152Q268 152 253 123T272 57"
          fill="none"
          stroke="#fdffe2"
          strokeWidth="2.5"
          strokeDasharray="4 6"
          strokeLinecap="round"
        />
        <g fill="#ffd381" stroke="white" strokeWidth="3">
          <circle cx="170" cy="188" r="6" />
          <circle cx="221" cy="152" r="5" />
          <circle cx="253" cy="123" r="4" />
        </g>
        <path d="M272 52V18" stroke="#193e4d" strokeWidth="2.5" />
        <path
          d="M273 18q11-5 21 0t17 0l-4 9 5 7q-8 5-18 0t-21 0"
          fill="#ff845c"
        />
        <g fill="#0c3946">
          <use href={`#${pine}`} transform="translate(332 160) scale(2)" />
          <use href={`#${pine}`} transform="translate(362 133) scale(3)" />
          <use href={`#${pine}`} transform="translate(390 147) scale(2.4)" />
          <use href={`#${pine}`} transform="translate(294 184) scale(1.3)" />
          <path d="M149 245l140-38 49-6 66-31v83Z" />
        </g>
      </g>
    </svg>
  );
}
