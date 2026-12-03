import { FormRedefinirSenha } from "@/components/FormRedefinirSenha"

/** Aberta pelo link do e-mail: /redefinir-senha?codigo=... */
export default async function RedefinirSenha({
  searchParams,
}: {
  searchParams: Promise<{ codigo?: string | string[] }>
}) {
  const { codigo } = await searchParams // o "?codigo=..." da URL
  return (
    <main>
      <FormRedefinirSenha codigo={typeof codigo === "string" ? codigo : ""} />
    </main>
  )
}
