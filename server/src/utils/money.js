/** Rounds to cents so 19.99 x 3 is 59.97, not 59.970000000000006. */
export const money = (n) => Math.round(n * 100) / 100;
