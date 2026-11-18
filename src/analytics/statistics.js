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
 * Computes the sample standard deviation (Bessel's correction, dividing by
 * n-1) of a numeric array. This is the estimator inferential statistics
 * uses when `arr` is treated as a sample drawn from a larger population
 * (e.g. estimating a standard error for a confidence interval) - as opposed
 * to `stdDev` above, which treats `arr` as the whole population being
 * described (e.g. the population spread a z-score is measured against).
 *
 * @param {number[]} arr - Array of numbers.
 * @returns {number} The sample standard deviation of `arr`, or 0 if `arr`
 *   has fewer than 2 elements.
 */
export function sampleStdDev(arr) {
  if (!arr || arr.length < 2) return 0;
  const avg = mean(arr);
  const sumSquaredDiffs = arr.reduce((sum, value) => sum + (value - avg) ** 2, 0);
  return Math.sqrt(sumSquaredDiffs / (arr.length - 1));
}

// Standard normal cumulative distribution function, via the Abramowitz &
// Stegun erf approximation (max error ~1.5e-7). `meanChangeSignificance`
// uses this to convert a test statistic into a p-value, treating it as a
// z-statistic rather than a t-statistic - a normal approximation that's
// accurate once the sample size is reasonably large, which this project's
// contract-year samples comfortably are.
function normalCdf(z) {
  const sign = z < 0 ? -1 : 1;
  const x = Math.abs(z) / Math.SQRT2;
  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;
  const p = 0.3275911;
  const t = 1 / (1 + p * x);
  const erf = 1 - ((((a5 * t + a4) * t + a3) * t + a2) * t + a1) * t * Math.exp(-x * x);
  return 0.5 * (1 + sign * erf);
}

const Z_95 = 1.96;

/**
 * Tests whether the average of `arr` differs from 0, e.g. "is there a real
 * average scoring change in a contract year, or could this be noise?".
 * Reports both a 95% confidence interval on the mean and a two-tailed
 * p-value, since the interval says how big the true effect might be and the
 * p-value says how likely a result this size would be if there were no
 * real effect at all - neither answers the other's question on its own.
 *
 * @param {number[]} arr - Array of numbers (e.g. one point-change value per
 *   qualifying contract year across the whole sample).
 * @returns {{mean: number, marginOfError: number, lower: number, upper: number, pValue: number, n: number}}
 *   `pValue` is 1 and the interval collapses to the mean when `arr` has
 *   fewer than 2 values, since no spread can be estimated from one point.
 */
export function meanChangeSignificance(arr) {
  const list = arr ?? [];
  const n = list.length;
  const avg = mean(list);

  if (n < 2) {
    return { mean: avg, marginOfError: 0, lower: avg, upper: avg, pValue: 1, n };
  }

  const standardError = sampleStdDev(list) / Math.sqrt(n);
  const marginOfError = Z_95 * standardError;
  const zStatistic = standardError === 0 ? 0 : avg / standardError;
  const pValue = 2 * (1 - normalCdf(Math.abs(zStatistic)));

  return {
    mean: avg,
    marginOfError,
    lower: avg - marginOfError,
    upper: avg + marginOfError,
    pValue,
    n,
  };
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

/**
 * Computes the point-biserial correlation (r) between a binary variable
 * (e.g. "is this a contract year?", coded 0/1) and a continuous variable
 * (e.g. the size of a scoring change), answering "is contract-year status
 * linked to how much scoring changes?" Point-biserial r is mathematically
 * identical to the Pearson formula above when one input is binary, so this
 * is an explicitly-named wrapper for that specific use rather than separate
 * math - named for what the question actually is, since r on its own says
 * how strong a link is but not how many points that link is worth.
 *
 * @param {number[]} binaryArray - Array of 0/1 values.
 * @param {number[]} continuousArray - Array of numbers, same length as
 *   `binaryArray`.
 * @returns {number} The point-biserial correlation coefficient.
 */
export function pointBiserialCorrelation(binaryArray, continuousArray) {
  return pearsonCorrelation(binaryArray, continuousArray);
}
