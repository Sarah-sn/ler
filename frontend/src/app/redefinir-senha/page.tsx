import { FormRedefinirSenha } from "@/components/FormRedefinirSenha"

export default async function RedefinirSenha({
  searchParams,
}: {
  searchParams: Promise<{ codigo?: string | string[] }>
}) {
  const { codigo } = await searchParams
  return (
    <main>
      <FormRedefinirSenha codigo={typeof codigo === "string" ? codigo : ""} />
    </main>
  )
}
