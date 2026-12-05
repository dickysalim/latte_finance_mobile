/** Native phones use their own keyboard. The web build draws one (phoneKeyboard.web.ts). */
export function installPhoneKeyboard() {}

export function dropKeyboard() {}

export function followKeyboard(_el: unknown, _overlap: number): () => void {
  return () => {};
}
