<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\PageView;
use App\Services\GeoIpLocationService;
use App\Services\GoogleAnalyticsService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class AnalyticsController extends Controller
{
    private const DASHBOARD_TIMEZONE = 'America/Sao_Paulo';

    public function __construct(
        private readonly GeoIpLocationService $geoIpLocationService,
        private readonly GoogleAnalyticsService $googleAnalyticsService,
    ) {
    }

    public function track(Request $request): JsonResponse
    {
        $data = $request->validate([
            'visitor_id' => ['required', 'string', 'max:64'],
            'page_type' => ['required', 'string', 'max:32'],
            'page_key' => ['required', 'string', 'max:255'],
            'page_title' => ['nullable', 'string', 'max:255'],
            'path' => ['required', 'string', 'max:255'],
            'referrer' => ['nullable', 'string', 'max:255'],
        ]);

        $location = $this->geoIpLocationService->resolve($request->ip());

        if (
            $location['country'] === null
            && $location['state'] === null
            && $location['city'] === null
        ) {
            Log::warning('Geolocalizacao nao resolvida para visualizacao de pagina.', [
                'request_ip' => $request->ip(),
                'remote_addr' => $request->server('REMOTE_ADDR'),
                'x_forwarded_for' => $request->header('X-Forwarded-For'),
                'cf_connecting_ip' => $request->header('CF-Connecting-IP'),
                'path' => $data['path'],
            ]);
        }

        PageView::create([
            ...$data,
            'ip_hash' => hash('sha256', (string) $request->ip()),
            'device_type' => $this->resolveDeviceType((string) $request->userAgent()),
            'country' => $location['country'],
            'state' => $location['state'],
            'city' => $location['city'],
            'viewed_at' => now(),
        ]);

        return response()->json([
            'message' => 'Visualizacao registrada com sucesso.',
        ], 201);
    }

    public function summary(Request $request): JsonResponse
    {
        if (! $request->user()?->tokenCan('dashboard')) {
            return response()->json([
                'message' => 'Sem permissao para visualizar metricas.',
            ], 403);
        }

        $now = now(self::DASHBOARD_TIMEZONE);
        $last7Days = $now->copy()->subDays(7);
        $last30Days = $now->copy()->subDays(30);

        $totalViews = PageView::count();
        $uniqueVisitors = PageView::distinct('visitor_id')->count('visitor_id');
        $viewsLast7Days = PageView::where('viewed_at', '>=', $last7Days)->count();
        $uniqueVisitorsLast7Days = PageView::where('viewed_at', '>=', $last7Days)->distinct('visitor_id')->count('visitor_id');
        $viewsLast30Days = PageView::where('viewed_at', '>=', $last30Days)->count();

        $topPages = PageView::query()
            ->select([
                'page_type',
                'page_key',
                'page_title',
                'path',
                DB::raw('COUNT(*) as views'),
                DB::raw('COUNT(DISTINCT visitor_id) as unique_visitors'),
                DB::raw('MAX(viewed_at) as last_viewed_at'),
            ])
            ->groupBy('page_type', 'page_key', 'page_title', 'path')
            ->orderByDesc('views')
            ->limit(10)
            ->get();

        $dailyViews = PageView::query()
            ->select(['visitor_id', 'viewed_at'])
            ->where('viewed_at', '>=', $last7Days->copy()->startOfDay()->utc())
            ->orderBy('viewed_at')
            ->get()
            ->groupBy(function (PageView $pageView) {
                return $pageView->viewed_at
                    ->copy()
                    ->timezone(self::DASHBOARD_TIMEZONE)
                    ->format('Y-m-d');
            })
            ->map(function ($rows, string $day) {
                return [
                    'day' => Carbon::createFromFormat('Y-m-d', $day, self::DASHBOARD_TIMEZONE)->format('Y-m-d'),
                    'views' => $rows->count(),
                    'unique_visitors' => $rows->pluck('visitor_id')->unique()->count(),
                ];
            })
            ->values();

        $topReferrers = PageView::query()
            ->select([
                'referrer',
                DB::raw('COUNT(*) as views'),
            ])
            ->whereNotNull('referrer')
            ->where('referrer', '!=', '')
            ->groupBy('referrer')
            ->orderByDesc('views')
            ->limit(5)
            ->get();

        $topLocations = PageView::query()
            ->select([
                'country',
                'state',
                'city',
                DB::raw('COUNT(*) as views'),
                DB::raw('COUNT(DISTINCT visitor_id) as unique_visitors'),
            ])
            ->where(function ($query) {
                $query
                    ->whereNotNull('country')
                    ->orWhereNotNull('state')
                    ->orWhereNotNull('city');
            })
            ->groupBy('country', 'state', 'city')
            ->orderByDesc('views')
            ->limit(10)
            ->get();

        $deviceBreakdown = PageView::query()
            ->select([
                'device_type',
                DB::raw('COUNT(*) as views'),
                DB::raw('COUNT(DISTINCT visitor_id) as unique_visitors'),
            ])
            ->whereNotNull('device_type')
            ->groupBy('device_type')
            ->orderByDesc('views')
            ->get();

        $googleAnalytics = null;

        try {
            $googleAnalytics = $this->googleAnalyticsService->summary();
        } catch (\Throwable $exception) {
            Log::warning('Nao foi possivel consultar o Google Analytics.', [
                'message' => $exception->getMessage(),
                'exception' => $exception::class,
            ]);
        }

        return response()->json([
            'overview' => [
                'total_views' => $totalViews,
                'unique_visitors' => $uniqueVisitors,
                'views_last_7_days' => $viewsLast7Days,
                'unique_visitors_last_7_days' => $uniqueVisitorsLast7Days,
                'views_last_30_days' => $viewsLast30Days,
            ],
            'top_pages' => $topPages,
            'daily_views' => $dailyViews,
            'top_referrers' => $topReferrers,
            'top_locations' => $topLocations,
            'device_breakdown' => $deviceBreakdown,
            'google_analytics' => $googleAnalytics,
        ]);
    }

    private function resolveDeviceType(string $userAgent): string
    {
        $agent = strtolower($userAgent);

        if ($agent === '') {
            return 'desktop';
        }

        $tabletSignals = [
            'ipad',
            'tablet',
            'playbook',
            'silk',
            'kindle',
            'sm-t',
            'lenovo tab',
            'galaxy tab',
        ];

        foreach ($tabletSignals as $signal) {
            if (str_contains($agent, $signal)) {
                return 'tablet';
            }
        }

        if (str_contains($agent, 'android') && ! str_contains($agent, 'mobile')) {
            return 'tablet';
        }

        $mobileSignals = [
            'iphone',
            'ipod',
            'android',
            'mobile',
            'windows phone',
            'opera mini',
            'blackberry',
        ];

        foreach ($mobileSignals as $signal) {
            if (str_contains($agent, $signal)) {
                return 'mobile';
            }
        }

        return 'desktop';
    }
}
