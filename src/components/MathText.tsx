import React from 'react';

/**
 * Parses inline mathematical subscript/superscript tokens such as:
 *   V_k, Z_{L+C}, I_{entrantes}, θ_Z, X_{L1}, V_fuente, N_e, 10^{-3}
 * into proper HTML <sub> and <sup> elements so raw LaTeX/underscore syntax
 * is never displayed literally to students.
 */
const MATH_TOKEN_RE =
  /([A-Za-zΑ-Ωα-ωθΣ])(?:_\{([^}]+)\}|_([A-Za-z0-9₁₂₃]+))|\^\{([^}]+)\}|\^([0-9+-]+)/g;

export interface MathTextProps {
  text: string;
  className?: string;
}

export const MathText: React.FC<MathTextProps> = ({ text, className }) => {
  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let keyCounter = 0;

  MATH_TOKEN_RE.lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = MATH_TOKEN_RE.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const baseChar = match[1];
    const subBrace = match[2];
    const subSimple = match[3];
    const supBrace = match[4];
    const supSimple = match[5];

    if (baseChar && (subBrace !== undefined || subSimple !== undefined)) {
      const subText = subBrace ?? subSimple;
      nodes.push(
        <React.Fragment key={`m-${keyCounter++}`}>
          {baseChar}
          <sub className="text-[0.72em] leading-none align-[-0.22em] font-normal">
            {subText}
          </sub>
        </React.Fragment>
      );
    } else if (supBrace !== undefined || supSimple !== undefined) {
      const supText = supBrace ?? supSimple;
      nodes.push(
        <sup
          key={`m-${keyCounter++}`}
          className="text-[0.72em] leading-none align-[0.35em] font-normal"
        >
          {supText}
        </sup>
      );
    }

    lastIndex = MATH_TOKEN_RE.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  if (className) {
    return <span className={className}>{nodes}</span>;
  }
  return <>{nodes}</>;
};

/**
 * Renders formatted subscript/superscript tokens as SVG <tspan> elements
 * inside an SVG <text> node.
 */
export function renderSvgMath(text: string): React.ReactNode {
  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let keyCounter = 0;

  const re = new RegExp(MATH_TOKEN_RE.source, 'g');
  let match: RegExpExecArray | null;

  while ((match = re.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(
        <tspan key={`t-${keyCounter++}`}>{text.slice(lastIndex, match.index)}</tspan>
      );
    }

    const baseChar = match[1];
    const subBrace = match[2];
    const subSimple = match[3];
    const supBrace = match[4];
    const supSimple = match[5];

    if (baseChar && (subBrace !== undefined || subSimple !== undefined)) {
      const subText = subBrace ?? subSimple;
      nodes.push(
        <React.Fragment key={`s-${keyCounter++}`}>
          <tspan>{baseChar}</tspan>
          <tspan dy="0.28em" fontSize="74%">
            {subText}
          </tspan>
          <tspan dy="-0.28em">{'\u200B'}</tspan>
        </React.Fragment>
      );
    } else if (supBrace !== undefined || supSimple !== undefined) {
      const supText = supBrace ?? supSimple;
      nodes.push(
        <React.Fragment key={`p-${keyCounter++}`}>
          <tspan dy="-0.34em" fontSize="74%">
            {supText}
          </tspan>
          <tspan dy="0.34em">{'\u200B'}</tspan>
        </React.Fragment>
      );
    }

    lastIndex = re.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(<tspan key={`t-${keyCounter++}`}>{text.slice(lastIndex)}</tspan>);
  }

  return nodes;
}
