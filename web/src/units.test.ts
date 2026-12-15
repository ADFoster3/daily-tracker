import { describe, expect, test } from 'vitest'
import { feetInchesToCm, flOzToMl, mlToFlOz } from './units'

describe('feetInchesToCm', () => {
  test.each([
    [5, 11, 180.34],
    [6, 0, 182.88],
    [5, 0, 152.4],
  ])('%i ft %i in is %f cm', (feet, inches, cm) => {
    expect(feetInchesToCm(feet, inches)).toBe(cm)
  })
})

describe('fluid ounces', () => {
  test.each([
    [8, 237],
    [80, 2366],
  ])('%i fl oz is %i ml', (flOz, ml) => {
    expect(flOzToMl(flOz)).toBe(ml)
  })

  // The server keeps whole millilitres. Rounding must not change the goal someone typed.
  test('every goal from 17 to 270 fl oz comes back unchanged', () => {
    for (let flOz = 17; flOz <= 270; flOz++) {
      expect(mlToFlOz(flOzToMl(flOz))).toBe(flOz)
    }
  })
})
