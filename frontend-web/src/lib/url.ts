/** URL de una foto: absoluta (Cloudinary) o relativa tal cual la devuelve la API. */
export const urlFoto = (url: string | null | undefined): string => {
  const valor = String(url || '')
  return /^https?:\/\//.test(valor) ? valor : valor
}
