export function getRandomAccount(from: number, allAccounts: number[]): number {
  const validAccounts = allAccounts.filter(acc => acc !== from);
  const randomIndex = Math.floor(Math.random() * validAccounts.length);
  return validAccounts[randomIndex];
}

export function getRandomAmount(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function getRandomToken(tokens: string[]): string {
  const randomIndex = Math.floor(Math.random() * tokens.length);
  return tokens[randomIndex];
}

export function getRandomDelay(minMs: number, maxMs: number): number {
  return Math.floor(Math.random() * (maxMs - minMs + 1)) + minMs;
}

export function shouldExecute(probability: number): boolean {
  return Math.random() < probability;
}

export function getRandomTokenPair(tokens: string[]): [string, string] {
  const inToken = getRandomToken(tokens);
  let outToken = getRandomToken(tokens);
  while (outToken === inToken) {
    outToken = getRandomToken(tokens);
  }
  return [inToken, outToken];
}
