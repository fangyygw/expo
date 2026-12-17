export async function awaitControl<T>(
  read: () => T,
  matches: (actual: T) => boolean,
  describe: (actual: T) => string
): Promise<T> {
  const deadline = Date.now() + 1200;
  let actual = read();
  while (!matches(actual) && Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, 40));
    actual = read();
  }
  if (!matches(actual)) throw new Error(describe(actual));
  return actual;
}
