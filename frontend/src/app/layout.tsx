import type { Metadata } from "next"
import { BarraLateral } from "@/components/BarraLateral"
import { BotaoPostar } from "@/components/BotaoPostar"
import { ChuvaDeEstrelas } from "@/components/ChuvaDeEstrelas"
import "@fontsource/cormorant-garamond/600.css"
import "@fontsource/josefin-slab/400.css"
import "@fontsource/josefin-slab/400-italic.css"
import "@fontsource/josefin-slab/600.css"
import "./globals.css"

export const metadata: Metadata = {
  title: "LER - Livros, Estrelas e Reinos",
  description: "Rede social para quem ama ler",
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>
        <div className="app">
          <BarraLateral />
          <div className="conteudo">
            <p className="faixa">Livros, Estrelas e Reinos: cada livro, um reino para dissertar</p>
            {children}
          </div>
        </div>
        <BotaoPostar />
        <ChuvaDeEstrelas />
      </body>
    </html>
  )
}
