/** Accord simple en français : singulier pour 0 et 1, « s » à partir de 2. */
export const accorder = (nombre: number, mot: string): string => (nombre > 1 ? `${mot}s` : mot)
