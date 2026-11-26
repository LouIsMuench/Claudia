// The only place model IDs appear in code. They are defaults for the settings fields, chosen from
// the OpenRouter model list on 2026-11-24 (see SPEC 0); the user can change them in the settings.
export const DEFAULT_MODELS = {
  /** vision + structured outputs; ≈ 0.04 ct per classification */
  classify: 'anthropic/claude-haiku-5.5',
  /** chat with Claudia (phase 3) */
  chat: 'anthropic/claude-sonnet-5.5',
  /** colour analysis from the avatar photo (phase 6): strong vision model, runs once; ≈ 3–4 ct per analysis */
  analyze: 'anthropic/claude-opus-5.5',
  /** try-on image generation (phase 4) */
  image: 'google/gemini-nano-banana-2.1',
} as const

export type ModelRole = keyof typeof DEFAULT_MODELS
export type ModelSettings = Record<ModelRole, string>
