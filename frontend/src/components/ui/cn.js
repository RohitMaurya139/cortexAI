// Joins class names, dropping falsy values. Keeps conditional variants
// readable without pulling in a dependency for eleven characters of logic.
export const cn = (...parts) => parts.filter(Boolean).join(" ")
