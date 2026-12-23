const TIMEOUT_MS = 15_000;

// Sem rede o SDK deixa a gravação pendente para sempre.
export function withTimeout<T>(promise: Promise<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Sem resposta da nuvem')), TIMEOUT_MS);
    promise.then(resolve, reject).finally(() => clearTimeout(timer));
  });
}
