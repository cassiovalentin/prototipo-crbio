# Front-end Next.js

Interface em React + Next.js para consumir a API Laravel de usuarios, login e artigos.

## Requisitos

- Node.js 22+
- API Laravel rodando em `http://127.0.0.1:8000`

## Configuracao

Copie `.env.example` para `.env.local` se quiser alterar a URL da API:

```bash
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000/api
```

Para producao, use `.env.production` com:

```bash
NEXT_PUBLIC_API_URL=https://www.estudantedeti.com.br/api
```

## Como rodar

```bash
npm run dev
```

Abra `http://localhost:3000`.

## Rotas

- `/login`
- `/register`
- `/dashboard`

## Recursos

- Login em pagina dedicada
- Cadastro em pagina dedicada
- Dashboard autenticado para artigos
- Protecao de rotas com `middleware.ts`
- Sessao persistida em cookies
- Criacao de artigo autenticada
- Edicao e exclusao apenas para artigos do usuario logado
- Busca por titulo, conteudo e autor
