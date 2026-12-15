// The server stores metric. These convert to and from what the app shows.

const CM_PER_INCH = 2.54
const ML_PER_FL_OZ = 29.5735295625 // US fluid ounce

export function feetInchesToCm(feet: number, inches: number): number {
  const cm = (feet * 12 + inches) * CM_PER_INCH
  return Math.round(cm * 100) / 100 // two decimals, the same as the database keeps
}

export function flOzToMl(flOz: number): number {
  return Math.round(flOz * ML_PER_FL_OZ)
}

export function mlToFlOz(ml: number): number {
  return Math.round(ml / ML_PER_FL_OZ)
}

// For single drinks, where 16.9 fl oz shouldn't turn into 17.
export function mlToFlOzOneDecimal(ml: number): number {
  return Math.round((ml / ML_PER_FL_OZ) * 10) / 10
}

const KG_PER_LB = 0.45359237

export function lbToKg(lb: number): number {
  return Math.round(lb * KG_PER_LB * 100) / 100 // two decimals, the same as the database keeps
}

// Scales show tenths of a pound.
export function kgToLb(kg: number): number {
  return Math.round((kg / KG_PER_LB) * 10) / 10
}
