# Front-end React + Vite

Versao pronta para servir a experiencia publica e o painel em React + Vite.

## Ambiente

- URL do front: `https://www.estudantedeti.com.br/`
- URL da API: `https://www.estudantedeti.com.br/api`

## Configuracao

Use `.env.production`:

```env
VITE_API_URL=https://www.estudantedeti.com.br/api
```

## Desenvolvimento

```bash
npm run dev
```

## Build

```bash
npm run build
```

O build sera gerado em `dist`.

## Publicacao na HostGator

1. Rode `npm run build`
2. Abra a pasta `dist`
3. Envie todo o conteudo de `dist` para `public_html/app`
4. Mantenha o arquivo `.htaccess` gerado dentro da pasta publicada

## Rotas

- `/`
- `/artigos/:id/:slug?`
- `/login`
- `/register`
- `/dashboard`

## Observacao

O Vite esta configurado com `base: /`, entao o deploy esperado e na raiz publica do site.
