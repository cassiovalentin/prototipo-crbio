<?php

namespace App\Services;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Throwable;

class GeoIpLocationService
{
    private const CACHE_TTL_SECONDS = 604800;

    /**
     * @return array{country: ?string, state: ?string, city: ?string}
     */
    public function resolve(?string $ip): array
    {
        if (! $this->isEnabled() || ! $this->isLookupCandidate($ip)) {
            return $this->emptyLocation();
        }

        return Cache::remember(
            'analytics:geoip:' . sha1((string) $ip),
            now()->addSeconds(self::CACHE_TTL_SECONDS),
            fn () => $this->lookup((string) $ip),
        );
    }

    private function isEnabled(): bool
    {
        return (bool) config('services.analytics_geoip.enabled', true);
    }

    private function isLookupCandidate(?string $ip): bool
    {
        if (! is_string($ip) || $ip === '') {
            return false;
        }

        return filter_var(
            $ip,
            FILTER_VALIDATE_IP,
            FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE,
        ) !== false;
    }

    /**
     * @return array{country: ?string, state: ?string, city: ?string}
     */
    private function lookup(string $ip): array
    {
        $endpoint = str_replace('{ip}', urlencode($ip), (string) config('services.analytics_geoip.url'));

        if ($endpoint === '') {
            return $this->emptyLocation();
        }

        try {
            $response = Http::acceptJson()
                ->timeout((int) config('services.analytics_geoip.timeout', 4))
                ->get($endpoint);
        } catch (Throwable) {
            return $this->emptyLocation();
        }

        if (! $response->ok()) {
            return $this->emptyLocation();
        }

        $payload = $response->json();

        if (! is_array($payload)) {
            return $this->emptyLocation();
        }

        if (($payload['success'] ?? true) === false) {
            return $this->emptyLocation();
        }

        return [
            'country' => $this->normalize($payload['country'] ?? $payload['country_name'] ?? null),
            'state' => $this->normalize($payload['region'] ?? $payload['region_name'] ?? $payload['state_prov'] ?? null),
            'city' => $this->normalize($payload['city'] ?? null),
        ];
    }

    /**
     * @return array{country: null, state: null, city: null}
     */
    private function emptyLocation(): array
    {
        return [
            'country' => null,
            'state' => null,
            'city' => null,
        ];
    }

    private function normalize(mixed $value): ?string
    {
        if (! is_string($value)) {
            return null;
        }

        $value = trim($value);

        return $value !== '' ? mb_substr($value, 0, 120) : null;
    }
}
