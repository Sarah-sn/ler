# 📜🪶 LER – Livros, Estrelas e Reinos

Rede social para leitoras, no estilo do Twitter: cada leitora disserta sobre os livros que leu, dá uma nota de 1 a 5 estrelas e conversa com outras leitoras nos comentários.

> *Livros, Estrelas e Reinos: cada livro, um reino para dissertar.*

O foco do projeto é o **frontend com framework (Next.js)**. O backend em Python e o banco SQLite dão suporte aos dados.

---

## ✨ Funcionalidades

### Para as leitoras
- **Cadastro simples:** só nome de usuário, e-mail e senha, com aceite da Política de Privacidade.
- **Entrar e sair** da conta.
- **Esqueci minha senha:** link enviado por e-mail (pelo Brevo), válido por 30 minutos e de uso único.
- **Novo post em um pergaminho** ("Disserte aqui"), com escolha do livro, nota de 1 a 5 estrelas e aviso de **SPOILER**. Com o aviso, o texto fica escondido até a pessoa clicar em "Mostrar spoiler".
- **Curtidas** em posts e comentários (vale curtir o próprio post).
- **Comentários e respostas citando o comentário original**, no estilo do WhatsApp.
- **Perfil** com foto, pequena bio (até 160 caracteres), lista de posts e botão para escrever um novo post.
- **Catálogo** de livros, página de cada livro e ranking de **Melhores Avaliações**.

### Para a administradora
- **Cadastrar, editar e apagar livros:** título, autora, gênero, sinopse e capa por link da internet, com prévia.
- **Frases marcantes** de cada livro: adicionar, editar e apagar.
- A média de estrelas de cada livro é calculada sozinha, usando a **avaliação mais recente** de cada leitora.

### Layout
- Feito para **computador e celular**. No celular, o menu lateral vira uma barra de navegação embaixo da tela.
- Cores principais: rosa bebê `#F4C2D7` e lilás `#C8A2C8`, com detalhes em turquesa escuro.

---

## 🛠️ Tecnologias

| Parte | Tecnologia |
|---|---|
| Frontend | [Next.js 16](https://nextjs.org/) (App Router) + React 19 + TypeScript |
| Estilos | CSS Modules + fontes Cormorant Garamond e Josefin Slab (Fontsource) |
| Backend (API) | Python + [FastAPI](https://fastapi.tiangolo.com/) |
| Banco de dados | SQLite com [SQLModel](https://sqlmodel.tiangolo.com/) |
| Segurança | Senhas criptografadas com bcrypt e login por token |

---

## 📁 Estrutura de pastas

```
ler/
├── backend/                 → API em Python (porta 8000)
│   ├── main.py              → inicia a API e junta as rotas
│   ├── database.py          → conexão com o SQLite (ler.db)
│   ├── models.py            → tabelas e formatos dos dados
│   ├── email_envio.py       → envio de e-mails pelo Brevo
│   ├── requirements.txt     → bibliotecas do Python
│   └── routers/             → rotas da API
│       ├── auth.py          → cadastro, entrar, sair, esqueci minha senha
│       ├── livros.py        → livros e frases marcantes
│       ├── posts.py         → posts e curtidas
│       ├── comentarios.py   → comentários, respostas e curtidas
│       └── perfis.py        → perfil, bio e foto
│
└── frontend/                → site em Next.js (porta 3000)
    ├── public/              → imagens fixas (logo)
    └── src/
        ├── app/             → páginas (cada pasta vira um endereço)
        │   ├── page.tsx               → / (feed)
        │   ├── livros/                → /livros e /livros/[id]
        │   ├── posts/[id]/            → /posts/[id] (post + comentários)
        │   ├── perfil/[usuario]/      → /perfil/[usuario]
        │   ├── postar/                → /postar
        │   ├── entrar/ e cadastro/    → login e cadastro
        │   ├── admin/livros/          → área da administradora
        │   └── privacidade/           → Política de Privacidade
        ├── components/      → peças reutilizáveis (CardPost, Pergaminho, Avatar...)
        ├── services/        → conversa com a API (api.ts) e sessão (sessao.ts)
        └── styles/          → cores e fontes (tokens.css)
```

---

## ▶️ Como rodar o projeto

### O que precisa estar instalado
- [Python](https://www.python.org/downloads/) 3.10 ou mais novo
- [Node.js](https://nodejs.org/) 20 ou mais novo
- [Git](https://git-scm.com/)

São usadas **duas janelas do terminal**: uma para o backend e outra para o frontend.

### 1. Baixar o projeto
```
git clone https://github.com/Sarah-sn/ler.git
cd ler
```

### 2. Backend (janela 1)
```
cd backend
python -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.txt
```

Crie um arquivo chamado **`.env`** dentro da pasta `backend` com o e-mail que será da administradora:
```
ADMIN_EMAIL=seu.email@exemplo.com
```

Ligue a API:
```
.venv\Scripts\python.exe -m uvicorn main:app --reload
```
A API fica em http://localhost:8000. A documentação automática fica em http://localhost:8000/docs.

> No Linux ou Mac, troque `.venv\Scripts\python.exe` por `.venv/bin/python`.

### 3. Frontend (janela 2)
```
cd frontend
npm install
npm run dev
```
Abra **http://localhost:3000** no navegador.

### 4. Primeiro acesso
1. Cadastre-se no site usando **o mesmo e-mail do `ADMIN_EMAIL`**. Essa conta vira a administradora.
2. Em **Livros, frases e fanarts**, cadastre os primeiros livros.
3. Crie outras contas para testar posts, curtidas e comentários.

Para desligar os servidores, aperte **Ctrl + C** em cada janela.

---

## 🌐 Publicar online (Render + Vercel)

O GitHub guarda o código; o site roda em dois serviços gratuitos ligados a este repositório:

**1. Backend no [Render](https://render.com)** (New → Web Service → este repositório)
- Root Directory: `backend`
- Build Command: `pip install -r requirements.txt`
- Start Command: `uvicorn main:app --host 0.0.0.0 --port $PORT`
- Variáveis de ambiente:
  - `ADMIN_EMAIL` = e-mail da administradora
  - `FRONTEND_URL` = endereço do site no Vercel (ex.: `https://ler-xyz.vercel.app`)
  - `BREVO_API_KEY` = chave da API do [Brevo](https://www.brevo.com) (para o "Esqueci minha senha")
  - `EMAIL_REMETENTE` = e-mail verificado como remetente no Brevo

**2. Frontend no [Vercel](https://vercel.com)** (Add New → Project → este repositório)
- Root Directory: `frontend`
- Variável de ambiente: `NEXT_PUBLIC_API_URL` = endereço do backend no Render (ex.: `https://ler-api.onrender.com`)

> Sem essas variáveis, o projeto usa `localhost` e funciona normalmente no computador.

⚠️ No plano grátis do Render o disco é temporário: o banco `ler.db` e as fotos são apagados quando o serviço reinicia, e ele "dorme" após 15 minutos sem visitas. Serve para demonstração; para uso real, o ideal é trocar para PostgreSQL.

---

## 🔒 Privacidade e segurança
- As senhas nunca são guardadas como foram digitadas, só criptografadas (bcrypt).
- O link de nova senha vale 30 minutos, só pode ser usado uma vez e o banco guarda apenas o hash dele. A resposta é sempre a mesma, exista ou não a conta.
- Só a administradora consegue cadastrar, editar ou apagar livros e frases. O backend confere isso em toda requisição, não só a tela.
- Cada leitora só consegue editar o **próprio** perfil.
- A foto de perfil é conferida pelo conteúdo do arquivo (JPG, PNG ou WEBP, até 2 MB).
- Ficam **fora do GitHub** (pelo `.gitignore`): o `.env`, o banco `ler.db`, as fotos enviadas e as pastas `node_modules` e `.venv`.

---

## 🚧 Próximos passos
- Fanarts dos livros com crédito das artistas
- Fotos nos posts
- Recuperação de senha por e-mail

---

Desenvolvido por [Sarah](https://github.com/Sarah-sn) como trabalho acadêmico.
