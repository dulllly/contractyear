/**
 * Generic statistical helper functions used across the analytics engine.
 * These are intentionally free of any NBA/contract-domain knowledge so they
 * can be reused and unit-tested in isolation.
 */

/**
 * Computes the arithmetic mean of a numeric array.
 *
 * @param {number[]} arr - Array of numbers.
 * @returns {number} The mean of `arr`, or 0 if `arr` is empty/nullish.
 */
export function mean(arr) {
  if (!arr || arr.length === 0) return 0;
  return arr.reduce((sum, value) => sum + value, 0) / arr.length;
}

/**
 * Computes the population standard deviation of a numeric array.
 *
 * @param {number[]} arr - Array of numbers.
 * @returns {number} The standard deviation of `arr`, or 0 if `arr` has
 *   fewer than 2 elements.
 */
export function stdDev(arr) {
  if (!arr || arr.length < 2) return 0;
  const avg = mean(arr);
  const squaredDiffs = arr.map((value) => (value - avg) ** 2);
  return Math.sqrt(mean(squaredDiffs));
}

/**
 * Computes the z-score of a value relative to a mean and standard deviation,
 * i.e. how many standard deviations `value` is from `mean`.
 *
 * @param {number} value - The value to score.
 * @param {number} mean - The mean of the reference distribution.
 * @param {number} stdDev - The standard deviation of the reference distribution.
 * @returns {number} The z-score, or 0 if `stdDev` is 0 (no variance).
 */
export function zScore(value, mean, stdDev) {
  if (!stdDev) return 0;
  return (value - mean) / stdDev;
}

/**
 * Computes the Pearson correlation coefficient (r) between two equal-length
 * numeric arrays, measuring the strength/direction of their linear
 * relationship.
 *
 * @param {number[]} xArray - First array of numbers.
 * @param {number[]} yArray - Second array of numbers, same length as `xArray`.
 * @returns {number} A value between -1 (perfect negative correlation) and 1
 *   (perfect positive correlation), or 0 if the inputs are invalid or have
 *   no variance.
 */
export function pearsonCorrelation(xArray, yArray) {
  if (
    !xArray ||
    !yArray ||
    xArray.length !== yArray.length ||
    xArray.length === 0
  ) {
    return 0;
  }

  const xMean = mean(xArray);
  const yMean = mean(yArray);

  let numerator = 0;
  let xSumSquares = 0;
  let ySumSquares = 0;

  for (let i = 0; i < xArray.length; i += 1) {
    const xDiff = xArray[i] - xMean;
    const yDiff = yArray[i] - yMean;
    numerator += xDiff * yDiff;
    xSumSquares += xDiff ** 2;
    ySumSquares += yDiff ** 2;
  }

  const denominator = Math.sqrt(xSumSquares * ySumSquares);
  if (denominator === 0) return 0;

  return numerator / denominator;
}
