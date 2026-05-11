# Deploy Laravel na HostGator

## Estrutura recomendada

- `public_html/` -> recebe o conteudo da pasta `public` do Laravel
- `laravel-app/` -> recebe o restante do projeto Laravel, fora da pasta publica

Exemplo:

```text
/home/USUARIO_CPANEL/laravel-app
/home/USUARIO_CPANEL/public_html
```

## O que enviar para `laravel-app`

Envie para `laravel-app`:

- `app`
- `bootstrap`
- `config`
- `database`
- `resources`
- `routes`
- `storage`
- `vendor`
- `.env`
- `artisan`
- `composer.json`
- `composer.lock`

Nao envie a pasta `public` inteira para `laravel-app` se voce vai expor o site em `public_html`.

## O que enviar para `public_html`

Copie para `public_html` o conteudo da pasta `public` do Laravel:

- `index.php`
- `.htaccess`
- `favicon.ico`
- demais assets publicos

## Ajuste do `index.php`

Depois de copiar para `public_html`, ajuste o arquivo `public_html/index.php` para apontar para a pasta real do projeto.

Use este modelo:

```php
<?php

use Illuminate\Foundation\Application;
use Illuminate\Http\Request;

define('LARAVEL_START', microtime(true));

if (file_exists($maintenance = __DIR__.'/../laravel-app/storage/framework/maintenance.php')) {
    require $maintenance;
}

require __DIR__.'/../laravel-app/vendor/autoload.php';

$app = require_once __DIR__.'/../laravel-app/bootstrap/app.php';

$app->handleRequest(Request::capture());
```

## `.env` de producao

Exemplo:

```env
APP_NAME=Laravel
APP_ENV=production
APP_KEY=
APP_DEBUG=false
APP_URL=https://www.estudantedeti.com.br

DB_CONNECTION=mysql
DB_HOST=localhost
DB_PORT=3306
DB_DATABASE=cass1343_estudantedeti
DB_USERNAME=cass1343_admin
DB_PASSWORD=SUA_SENHA
```

## Permissoes importantes

Garanta escrita em:

- `storage`
- `bootstrap/cache`

## Banco de dados

Se nao houver terminal/SSH:

1. importe `deploy/hostgator_import.sql`
2. importe `deploy/hostgator_admin_user.sql`

## Usuario administrador inicial

- E-mail: `admin@estudantedeti.com.br`
- Senha temporaria: `Hostgator@2026!`

Troque essa senha imediatamente apos o primeiro login.
