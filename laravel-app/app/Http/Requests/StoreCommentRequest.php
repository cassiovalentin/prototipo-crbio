<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class StoreCommentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $body = strip_tags((string) $this->input('body', ''));
        $body = preg_replace('/[\x00-\x1F\x7F]/u', ' ', $body) ?? $body;
        $body = preg_replace('/\s{3,}/u', '  ', trim($body)) ?? trim($body);

        $this->merge([
            'body' => $body,
            'website' => (string) $this->input('website', ''),
            'form_started_at' => (int) $this->input('form_started_at', 0),
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'body' => ['required', 'string', 'min:2', 'max:1500'],
            'website' => ['nullable', 'string', 'max:0'],
            'form_started_at' => ['required', 'integer'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            $body = (string) $this->input('body', '');
            $startedAt = (int) $this->input('form_started_at', 0);
            $nowMs = (int) floor(microtime(true) * 1000);

            if ($startedAt <= 0 || ($nowMs - $startedAt) < 2500) {
                $validator->errors()->add('form_started_at', 'Aguarde alguns segundos antes de publicar o comentario.');
            }

            if ($startedAt > 0 && ($nowMs - $startedAt) > 7200000) {
                $validator->errors()->add('form_started_at', 'Recarregue a pagina e tente comentar novamente.');
            }

            if (preg_match('/(<script|javascript:|onerror=|onload=|union\s+select|drop\s+table|insert\s+into|delete\s+from|--|;\s*(select|drop|insert|delete|update))/i', $body)) {
                $validator->errors()->add('body', 'O comentario contem padroes bloqueados por seguranca.');
            }
        });
    }
}
