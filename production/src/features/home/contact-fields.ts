export const contactIntents = ["role", "project", "other"] as const;
export type ContactIntent = (typeof contactIntents)[number];

export const contactFieldLimits = {
  name: 120,
  email: 254,
  message: 3000,
} as const;
