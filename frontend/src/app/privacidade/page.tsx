export default function Privacidade() {
  return (
    <main style={{ fontFamily: "var(--fonte-post)", lineHeight: 1.7, maxWidth: 680 }}>
      <h1 style={{ fontFamily: "var(--fonte-titulo)", fontSize: "2.2rem" }}>Política de Privacidade</h1>
      <p>
        <em>Modelo para o projeto. Revise antes de publicar o site.</em>
      </p>

      <h2>Quais dados coletamos</h2>
      <p>
        Apenas nome de usuário, e-mail e senha. A senha é guardada criptografada: nem a administração do site consegue vê-la.
        Também guardamos o que você publica: posts, notas e comentários.
      </p>

      <h2>Para que usamos</h2>
      <p>Para manter sua conta, mostrar seus posts ao restante da comunidade e calcular a média de estrelas dos livros.</p>

      <h2>Seus direitos (LGPD)</h2>
      <p>Você pode pedir a exclusão da sua conta e de todos os seus dados a qualquer momento.</p>

      <h2>Armazenamento no navegador</h2>
      <p>Usamos o armazenamento do navegador apenas para manter você conectada. Não usamos cookies de rastreamento.</p>
    </main>
  )
}
