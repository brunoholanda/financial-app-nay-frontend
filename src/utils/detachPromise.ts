/**
 * Promise lançada por handlers de botão / efeitos onde o erro já foi exibido
 * (ex.: interceptor do axios). Evita “Unhandled rejection” no console do Vite.
 */
export function detachPromise(promise: Promise<unknown>): void {
  void promise.catch(() => {
    /* erro tratado em outro nível (antd message / interceptor) */
  });
}
