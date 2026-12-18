declare module '*.mjs' {
  export function checkPosterCompliance(text: string): { ok: boolean; violations: string[] }
  export function sanitizePosterCopy(text: string): string
}
