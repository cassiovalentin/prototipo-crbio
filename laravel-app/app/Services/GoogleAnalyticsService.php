<?php

namespace App\Services;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class GoogleAnalyticsService
{
    private const ACCESS_TOKEN_CACHE_KEY = 'google_analytics:access_token';
    private const SUMMARY_CACHE_KEY = 'google_analytics:summary';

    public function isConfigured(): bool
    {
        return $this->propertyId() !== ''
            && $this->clientEmail() !== ''
            && $this->privateKey() !== '';
    }

    /**
     * @return array{
     *   overview: array<string, int>,
     *   daily_views: array<int, array{day: string, views: int, unique_visitors: int}>,
     *   top_pages: array<int, array{page_title: string, path: string, views: int, unique_visitors: int}>,
     *   top_locations: array<int, array{country: ?string, state: ?string, city: ?string, views: int, unique_visitors: int}>
     * }|null
     */
    public function summary(): ?array
    {
        if (! $this->isConfigured()) {
            return null;
        }

        return Cache::remember(
            self::SUMMARY_CACHE_KEY,
            now()->addMinutes(5),
            function (): ?array {
                $overview = $this->runReport([
                    'dateRanges' => [
                        ['startDate' => '30daysAgo', 'endDate' => 'today'],
                    ],
                    'metrics' => [
                        ['name' => 'screenPageViews'],
                        ['name' => 'sessions'],
                        ['name' => 'totalUsers'],
                        ['name' => 'newUsers'],
                    ],
                ]);

                $dailyViews = $this->runReport([
                    'dateRanges' => [
                        ['startDate' => '7daysAgo', 'endDate' => 'today'],
                    ],
                    'dimensions' => [
                        ['name' => 'date'],
                    ],
                    'metrics' => [
                        ['name' => 'screenPageViews'],
                        ['name' => 'totalUsers'],
                    ],
                    'orderBys' => [
                        [
                            'dimension' => ['dimensionName' => 'date'],
                        ],
                    ],
                ]);

                $topPages = $this->runReport([
                    'dateRanges' => [
                        ['startDate' => '30daysAgo', 'endDate' => 'today'],
                    ],
                    'dimensions' => [
                        ['name' => 'pagePath'],
                        ['name' => 'pageTitle'],
                    ],
                    'metrics' => [
                        ['name' => 'screenPageViews'],
                        ['name' => 'totalUsers'],
                    ],
                    'orderBys' => [
                        [
                            'metric' => ['metricName' => 'screenPageViews'],
                            'desc' => true,
                        ],
                    ],
                    'limit' => '10',
                ]);

                $topLocations = $this->runReport([
                    'dateRanges' => [
                        ['startDate' => '30daysAgo', 'endDate' => 'today'],
                    ],
                    'dimensions' => [
                        ['name' => 'country'],
                        ['name' => 'region'],
                        ['name' => 'city'],
                    ],
                    'metrics' => [
                        ['name' => 'screenPageViews'],
                        ['name' => 'totalUsers'],
                    ],
                    'orderBys' => [
                        [
                            'metric' => ['metricName' => 'screenPageViews'],
                            'desc' => true,
                        ],
                    ],
                    'limit' => '10',
                ]);

                return [
                    'overview' => $this->mapOverview($overview),
                    'daily_views' => $this->mapDailyViews($dailyViews),
                    'top_pages' => $this->mapTopPages($topPages),
                    'top_locations' => $this->mapTopLocations($topLocations),
                ];
            },
        );
    }

    /**
     * @param  array<string, mixed>  $payload
     * @return array<string, mixed>
     */
    private function runReport(array $payload): array
    {
        $response = Http::withToken($this->accessToken())
            ->acceptJson()
            ->timeout(10)
            ->post(sprintf(
                'https://analyticsdata.googleapis.com/v1beta/properties/%s:runReport',
                $this->propertyId(),
            ), $payload);

        if (! $response->ok()) {
            throw new RuntimeException('Google Analytics Data API returned an error: ' . $response->body());
        }

        $json = $response->json();

        if (! is_array($json)) {
            throw new RuntimeException('Google Analytics Data API returned an invalid payload.');
        }

        return $json;
    }

    private function accessToken(): string
    {
        $cached = Cache::get(self::ACCESS_TOKEN_CACHE_KEY);

        if (is_string($cached) && $cached !== '') {
            return $cached;
        }

        $now = time();
        $claims = [
            'iss' => $this->clientEmail(),
            'scope' => 'https://www.googleapis.com/auth/analytics.readonly',
            'aud' => 'https://oauth2.googleapis.com/token',
            'exp' => $now + 3600,
            'iat' => $now,
        ];

        $jwt = $this->encodeJwt([
            'alg' => 'RS256',
            'typ' => 'JWT',
        ], $claims);

        $response = Http::asForm()
            ->acceptJson()
            ->timeout(10)
            ->post('https://oauth2.googleapis.com/token', [
                'grant_type' => 'urn:ietf:params:oauth:grant-type:jwt-bearer',
                'assertion' => $jwt,
            ]);

        if (! $response->ok()) {
            throw new RuntimeException('Google OAuth token request failed: ' . $response->body());
        }

        $payload = $response->json();

        if (! is_array($payload) || ! isset($payload['access_token'])) {
            throw new RuntimeException('Google OAuth token response is missing access_token.');
        }

        $token = (string) $payload['access_token'];
        $expiresIn = max(((int) ($payload['expires_in'] ?? 3600)) - 60, 60);

        Cache::put(self::ACCESS_TOKEN_CACHE_KEY, $token, now()->addSeconds($expiresIn));

        return $token;
    }

    /**
     * @param  array<string, mixed>  $header
     * @param  array<string, mixed>  $claims
     */
    private function encodeJwt(array $header, array $claims): string
    {
        $segments = [
            $this->base64UrlEncode(json_encode($header, JSON_THROW_ON_ERROR)),
            $this->base64UrlEncode(json_encode($claims, JSON_THROW_ON_ERROR)),
        ];

        $signingInput = implode('.', $segments);
        $privateKey = openssl_pkey_get_private($this->privateKey());

        if ($privateKey === false) {
            throw new RuntimeException('Unable to read Google Analytics private key.');
        }

        $signature = '';
        $signed = openssl_sign($signingInput, $signature, $privateKey, OPENSSL_ALGO_SHA256);
        openssl_free_key($privateKey);

        if (! $signed) {
            throw new RuntimeException('Unable to sign Google Analytics JWT.');
        }

        $segments[] = $this->base64UrlEncode($signature);

        return implode('.', $segments);
    }

    private function base64UrlEncode(string $value): string
    {
        return rtrim(strtr(base64_encode($value), '+/', '-_'), '=');
    }

    /**
     * @param  array<string, mixed>  $report
     * @return array<string, int>
     */
    private function mapOverview(array $report): array
    {
        $row = $report['rows'][0]['metricValues'] ?? [];

        return [
            'views_last_30_days' => (int) (($row[0]['value'] ?? 0)),
            'sessions_last_30_days' => (int) (($row[1]['value'] ?? 0)),
            'users_last_30_days' => (int) (($row[2]['value'] ?? 0)),
            'new_users_last_30_days' => (int) (($row[3]['value'] ?? 0)),
        ];
    }

    /**
     * @param  array<string, mixed>  $report
     * @return array<int, array{day: string, views: int, unique_visitors: int}>
     */
    private function mapDailyViews(array $report): array
    {
        $rows = $report['rows'] ?? [];

        if (! is_array($rows)) {
            return [];
        }

        return array_values(array_filter(array_map(function ($row) {
            $date = (string) ($row['dimensionValues'][0]['value'] ?? '');

            if (strlen($date) !== 8) {
                return null;
            }

            return [
                'day' => substr($date, 0, 4) . '-' . substr($date, 4, 2) . '-' . substr($date, 6, 2),
                'views' => (int) (($row['metricValues'][0]['value'] ?? 0)),
                'unique_visitors' => (int) (($row['metricValues'][1]['value'] ?? 0)),
            ];
        }, $rows)));
    }

    /**
     * @param  array<string, mixed>  $report
     * @return array<int, array{page_title: string, path: string, views: int, unique_visitors: int}>
     */
    private function mapTopPages(array $report): array
    {
        $rows = $report['rows'] ?? [];

        if (! is_array($rows)) {
            return [];
        }

        return array_values(array_map(function ($row) {
            return [
                'page_title' => (string) ($row['dimensionValues'][1]['value'] ?? ''),
                'path' => (string) ($row['dimensionValues'][0]['value'] ?? ''),
                'views' => (int) (($row['metricValues'][0]['value'] ?? 0)),
                'unique_visitors' => (int) (($row['metricValues'][1]['value'] ?? 0)),
            ];
        }, $rows));
    }

    /**
     * @param  array<string, mixed>  $report
     * @return array<int, array{country: ?string, state: ?string, city: ?string, views: int, unique_visitors: int}>
     */
    private function mapTopLocations(array $report): array
    {
        $rows = $report['rows'] ?? [];

        if (! is_array($rows)) {
            return [];
        }

        return array_values(array_map(function ($row) {
            return [
                'country' => $this->normalizeNullable($row['dimensionValues'][0]['value'] ?? null),
                'state' => $this->normalizeNullable($row['dimensionValues'][1]['value'] ?? null),
                'city' => $this->normalizeNullable($row['dimensionValues'][2]['value'] ?? null),
                'views' => (int) (($row['metricValues'][0]['value'] ?? 0)),
                'unique_visitors' => (int) (($row['metricValues'][1]['value'] ?? 0)),
            ];
        }, $rows));
    }

    private function normalizeNullable(mixed $value): ?string
    {
        if (! is_string($value)) {
            return null;
        }

        $value = trim($value);

        return $value !== '' ? $value : null;
    }

    private function propertyId(): string
    {
        return trim((string) config('services.google_analytics.property_id'));
    }

    private function clientEmail(): string
    {
        return trim((string) config('services.google_analytics.client_email'));
    }

    private function privateKey(): string
    {
        return str_replace('\n', "\n", trim((string) config('services.google_analytics.private_key')));
    }
}
