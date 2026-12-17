export async function waitForDemoSignal(check: () => boolean, failure: string) {
  const deadline = Date.now() + 2000;
  while (!check() && Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, 30));
  }
  if (!check()) throw new Error(failure);
}
