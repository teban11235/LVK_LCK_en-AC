export interface Complex {
  re: number;
  im: number;
}

export const DEG_TO_RAD = Math.PI / 180;
export const RAD_TO_DEG = 180 / Math.PI;

export function c(re: number, im = 0): Complex {
  return { re, im };
}

export function fromPolar(mag: number, angleDeg: number): Complex {
  const rad = angleDeg * DEG_TO_RAD;
  return {
    re: mag * Math.cos(rad),
    im: mag * Math.sin(rad),
  };
}

export function add(a: Complex, b: Complex): Complex {
  return { re: a.re + b.re, im: a.im + b.im };
}

export function sub(a: Complex, b: Complex): Complex {
  return { re: a.re - b.re, im: a.im - b.im };
}

export function mul(a: Complex, b: Complex): Complex {
  return {
    re: a.re * b.re - a.im * b.im,
    im: a.re * b.im + a.im * b.re,
  };
}

export function div(a: Complex, b: Complex): Complex {
  const denom = b.re * b.re + b.im * b.im;
  if (denom < 1e-12) {
    return { re: 0, im: 0 };
  }
  return {
    re: (a.re * b.re + a.im * b.im) / denom,
    im: (a.im * b.re - a.re * b.im) / denom,
  };
}

export function inv(z: Complex): Complex {
  return div(c(1, 0), z);
}

export function sumAll(items: Complex[]): Complex {
  return items.reduce((acc, item) => add(acc, item), c(0, 0));
}

export function mag(z: Complex): number {
  return Math.hypot(z.re, z.im);
}

export function angleDeg(z: Complex): number {
  if (Math.hypot(z.re, z.im) < 1e-9) return 0;
  let deg = Math.atan2(z.im, z.re) * RAD_TO_DEG;
  if (Math.abs(deg) < 1e-4) deg = 0;
  if (Math.abs(deg + 180) < 1e-4) deg = 180;
  return deg;
}

export function cleanZero(n: number, eps = 1e-5): number {
  return Math.abs(n) < eps ? 0 : n;
}

export function fmtNum(n: number, decimals = 2): string {
  const val = cleanZero(n);
  return val.toFixed(decimals);
}

export function fmtRect(z: Complex, decimals = 2, unit = ''): string {
  const r = cleanZero(z.re);
  const i = cleanZero(z.im);
  const sign = i < 0 ? ' − j' : ' + j';
  const suffix = unit ? ` ${unit}` : '';
  return `${r.toFixed(decimals)}${sign}${Math.abs(i).toFixed(decimals)}${suffix}`;
}

export function fmtPolar(z: Complex, decimals = 2, unit = ''): string {
  const m = cleanZero(mag(z));
  const a = cleanZero(angleDeg(z));
  const suffix = unit ? ` ${unit}` : '';
  return `${m.toFixed(decimals)} ∠ ${a.toFixed(1)}°${suffix}`;
}

export function fmtAdmittanceUnit(y: Complex, decimals = 2): { rect: string; polar: string; scaleLabel: string } {
  const m = mag(y);
  if (m < 0.1 && m > 0) {
    const scaled = { re: y.re * 1000, im: y.im * 1000 };
    return {
      rect: fmtRect(scaled, decimals, 'mS'),
      polar: fmtPolar(scaled, decimals, 'mS'),
      scaleLabel: 'mS',
    };
  }
  return {
    rect: fmtRect(y, decimals + 1, 'S'),
    polar: fmtPolar(y, decimals + 1, 'S'),
    scaleLabel: 'S',
  };
}

/** Reactances from physical L (mH) and C (uF) at frequency f (Hz) */
export function omegaFromFreq(freqHz: number): number {
  return 2 * Math.PI * freqHz;
}

export function xlFromL(freqHz: number, lMilliH: number): number {
  if (lMilliH <= 0) return 0;
  return omegaFromFreq(freqHz) * (lMilliH / 1000);
}

export function xcFromC(freqHz: number, cMicroF: number): number {
  if (cMicroF <= 0) return 0;
  return 1 / (omegaFromFreq(freqHz) * (cMicroF * 1e-6));
}

export interface SeriesRlcSolution {
  omega: number;
  Vs: Complex;
  ZR: Complex;
  ZL: Complex;
  ZC: Complex;
  ZT: Complex;
  I: Complex;
  VR: Complex;
  VL: Complex;
  VC: Complex;
  VSum: Complex;
  scalarVoltageSum: number;
  pf: number;
  pfAngleDeg: number;
  pfType: 'Retraso (Inductivo)' | 'Adelanto (Capacitivo)' | 'Unitario (Resonancia)';
  avgPowerW: number;
  apparentPowerVA: number;
  reactivePowerVAR: number;
}

export function solveSeriesRlc(params: {
  vsMag: number;
  vsAngle: number;
  freqHz: number;
  rOhm: number;
  lMilliH: number;
  cMicroF: number;
  useC?: boolean;
  useL?: boolean;
}): SeriesRlcSolution {
  const omega = omegaFromFreq(params.freqHz);
  const Vs = fromPolar(params.vsMag, params.vsAngle);
  const ZR = c(params.rOhm, 0);
  const xL = params.useL === false ? 0 : xlFromL(params.freqHz, params.lMilliH);
  const xC = params.useC === false ? 0 : xcFromC(params.freqHz, params.cMicroF);
  const ZL = c(0, xL);
  const ZC = c(0, -xC);
  const ZT = sumAll([ZR, ZL, ZC]);
  const I = div(Vs, ZT);
  const VR = mul(I, ZR);
  const VL = mul(I, ZL);
  const VC = mul(I, ZC);
  const VSum = sumAll([VR, VL, VC]);
  const scalarVoltageSum = mag(VR) + mag(VL) + mag(VC);

  const zAngle = angleDeg(ZT);
  const pf = Math.cos(zAngle * DEG_TO_RAD);
  let pfType: SeriesRlcSolution['pfType'] = 'Unitario (Resonancia)';
  if (ZT.im > 0.15) pfType = 'Retraso (Inductivo)';
  else if (ZT.im < -0.15) pfType = 'Adelanto (Capacitivo)';

  const apparentPowerVA = mag(Vs) * mag(I);
  const avgPowerW = apparentPowerVA * pf;
  const reactivePowerVAR = apparentPowerVA * Math.sin(zAngle * DEG_TO_RAD);

  return {
    omega,
    Vs,
    ZR,
    ZL,
    ZC,
    ZT,
    I,
    VR,
    VL,
    VC,
    VSum,
    scalarVoltageSum,
    pf,
    pfAngleDeg: zAngle,
    pfType,
    avgPowerW,
    apparentPowerVA,
    reactivePowerVAR,
  };
}

export interface ParallelRlcSolution {
  omega: number;
  E: Complex;
  IT: Complex;
  ZR: Complex;
  ZL: Complex;
  ZC: Complex;
  YR: Complex;
  YL: Complex;
  YC: Complex;
  YT: Complex;
  ZT: Complex;
  IR: Complex;
  IL: Complex;
  IC: Complex;
  ISum: Complex;
  scalarCurrentSum: number;
  netSusceptance: number;
  pf: number;
  pfAngleDeg: number;
  pfType: 'Retraso (Inductivo)' | 'Adelanto (Capacitivo)' | 'Unitario (Resonancia)';
  avgPowerW: number;
}

export function solveParallelRlc(params: {
  sourceType: 'voltage' | 'current';
  sourceMag: number;
  sourceAngle: number;
  freqHz: number;
  rOhm: number;
  lMilliH: number;
  cMicroF: number;
}): ParallelRlcSolution {
  const omega = omegaFromFreq(params.freqHz);
  const ZR = c(params.rOhm, 0);
  const xL = xlFromL(params.freqHz, params.lMilliH);
  const xC = xcFromC(params.freqHz, params.cMicroF);
  const ZL = c(0, xL);
  const ZC = c(0, -xC);

  const YR = params.rOhm > 0 ? c(1 / params.rOhm, 0) : c(0, 0);
  const YL = xL > 0 ? c(0, -1 / xL) : c(0, 0);
  const YC = xC > 0 ? c(0, 1 / xC) : c(0, 0);
  const YT = sumAll([YR, YL, YC]);
  const ZT = inv(YT);

  const src = fromPolar(params.sourceMag, params.sourceAngle);
  let E: Complex;
  let IT: Complex;
  if (params.sourceType === 'voltage') {
    E = src;
    IT = mul(E, YT);
  } else {
    IT = src;
    E = div(IT, YT);
  }

  const IR = mul(E, YR);
  const IL = mul(E, YL);
  const IC = mul(E, YC);
  const ISum = sumAll([IR, IL, IC]);
  const scalarCurrentSum = mag(IR) + mag(IL) + mag(IC);

  const netSusceptance = YT.im;
  // Impedance angle is negative of admittance angle
  const thetaVminusI = -angleDeg(YT);
  const pf = Math.cos(thetaVminusI * DEG_TO_RAD);

  let pfType: ParallelRlcSolution['pfType'] = 'Unitario (Resonancia)';
  if (netSusceptance < -1e-5) pfType = 'Retraso (Inductivo)';
  else if (netSusceptance > 1e-5) pfType = 'Adelanto (Capacitivo)';

  const avgPowerW = mag(E) * mag(IT) * pf;

  return {
    omega,
    E,
    IT,
    ZR,
    ZL,
    ZC,
    YR,
    YL,
    YC,
    YT,
    ZT,
    IR,
    IL,
    IC,
    ISum,
    scalarCurrentSum,
    netSusceptance,
    pf,
    pfAngleDeg: thetaVminusI,
    pfType,
    avgPowerW,
  };
}

/** Solve 2x2 complex linear system: a11*x1 + a12*x2 = b1, a21*x1 + a22*x2 = b2 */
export function solve2x2(
  a11: Complex,
  a12: Complex,
  a21: Complex,
  a22: Complex,
  b1: Complex,
  b2: Complex
): { x1: Complex; x2: Complex } {
  const det = sub(mul(a11, a22), mul(a12, a21));
  const d1 = sub(mul(b1, a22), mul(a12, b2));
  const d2 = sub(mul(a11, b2), mul(b1, a21));
  return {
    x1: div(d1, det),
    x2: div(d2, det),
  };
}
