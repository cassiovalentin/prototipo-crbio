# API de Artigos com Laravel

API em PHP com Laravel 12, autenticacao por token com Sanctum e banco MySQL.

## Requisitos

- Docker Desktop

## Como subir o projeto

```bash
docker compose up -d --build
docker compose exec app php artisan migrate
```

API disponivel em `http://localhost:8000`.

## Endpoints

### Autenticacao

- `POST /api/register`
- `POST /api/login`
- `POST /api/logout`

Exemplo de cadastro:

```json
{
  "name": "Maria",
  "email": "maria@example.com",
  "password": "secret123",
  "password_confirmation": "secret123"
}
```

### Artigos

- `GET /api/articles`
- `GET /api/articles/{id}`
- `POST /api/articles`
- `PUT /api/articles/{id}`
- `DELETE /api/articles/{id}`

Exemplo de artigo:

```json
{
  "title": "Meu artigo",
  "content": "Conteudo do artigo"
}
```

## Autenticacao nas rotas protegidas

Envie o token retornado no login ou cadastro no header:

```text
Authorization: Bearer SEU_TOKEN
Accept: application/json
```

## Banco de dados

Configuracao padrao do MySQL no `docker-compose.yml`:

- Database: `laravel_api`
- Usuario: `laravel`
- Senha: `secret`
- Root password: `root`
