<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class StoreContactMessageRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $sanitize = function (string $value): string {
            $value = strip_tags($value);
            $value = preg_replace('/[\x00-\x1F\x7F]/u', ' ', $value) ?? $value;
            return preg_replace('/\s{3,}/u', '  ', trim($value)) ?? trim($value);
        };

        $this->merge([
            'name' => $sanitize((string) $this->input('name', '')),
            'email' => trim((string) $this->input('email', '')),
            'subject' => $sanitize((string) $this->input('subject', '')),
            'message' => $sanitize((string) $this->input('message', '')),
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
            'name' => ['required', 'string', 'min:2', 'max:120'],
            'email' => ['required', 'email:rfc,dns', 'max:160'],
            'subject' => ['required', 'string', 'min:3', 'max:160'],
            'message' => ['required', 'string', 'min:10', 'max:4000'],
            'website' => ['nullable', 'string', 'max:0'],
            'form_started_at' => ['required', 'integer'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            $combined = implode(' ', [
                (string) $this->input('name', ''),
                (string) $this->input('subject', ''),
                (string) $this->input('message', ''),
            ]);
            $startedAt = (int) $this->input('form_started_at', 0);
            $nowMs = (int) floor(microtime(true) * 1000);

            if ($startedAt <= 0 || ($nowMs - $startedAt) < 2500) {
                $validator->errors()->add('form_started_at', 'Aguarde alguns segundos antes de enviar sua mensagem.');
            }

            if ($startedAt > 0 && ($nowMs - $startedAt) > 7200000) {
                $validator->errors()->add('form_started_at', 'Recarregue a pagina e tente novamente.');
            }

            if (preg_match('/(<script|javascript:|onerror=|onload=|union\s+select|drop\s+table|insert\s+into|delete\s+from|--|;\s*(select|drop|insert|delete|update))/i', $combined)) {
                $validator->errors()->add('message', 'A mensagem contem padroes bloqueados por seguranca.');
            }
        });
    }
}
