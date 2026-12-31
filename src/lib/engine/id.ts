/**
 * A new random id. `crypto.randomUUID` only exists on https and localhost, and
 * `run.sh` serves phones over plain http.
 */
export function newId(): string {
  if (crypto.randomUUID) return crypto.randomUUID();
  return [...crypto.getRandomValues(new Uint8Array(16))]
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}
