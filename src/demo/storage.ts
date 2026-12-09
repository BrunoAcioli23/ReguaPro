// Substituto de 'firebase/storage' no modo demonstração: a imagem vira data URL.
const arquivos = new Map<string, string>()

export const getStorage = (_app?: unknown) => ({})
export const ref = (_storage: unknown, path: string) => ({ path })

export async function uploadBytes(r: { path: string }, file: Blob, _meta?: unknown) {
  const url = await new Promise<string>((ok, fail) => {
    const fr = new FileReader()
    fr.onload = () => ok(fr.result as string)
    fr.onerror = () => fail(fr.error)
    fr.readAsDataURL(file)
  })
  arquivos.set(r.path, url)
  return { ref: r }
}

export async function getDownloadURL(r: { path: string }) {
  return arquivos.get(r.path) ?? ''
}
