<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreSitePageRequest;
use App\Http\Requests\UpdateSitePageRequest;
use App\Models\SitePage;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SitePageController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        if (! $request->user()?->tokenCan('dashboard')) {
            return response()->json([
                'message' => 'Sem permissao para listar paginas do site.',
            ], 403);
        }

        return response()->json(
            SitePage::query()
                ->orderBy('sort_order')
                ->orderBy('name')
                ->get()
        );
    }

    public function navigation(): JsonResponse
    {
        $pages = SitePage::query()
            ->where('is_published', true)
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get([
                'id',
                'name',
                'slug',
                'nav_label',
                'show_in_header',
                'show_in_footer',
                'sort_order',
            ]);

        return response()->json($pages);
    }

    public function show(string $slug): JsonResponse
    {
        $page = SitePage::query()
            ->where('slug', $slug)
            ->where('is_published', true)
            ->first();

        if (! $page) {
            return response()->json([
                'message' => 'Pagina nao encontrada.',
            ], 404);
        }

        return response()->json($page);
    }

    public function store(StoreSitePageRequest $request): JsonResponse
    {
        if (! $request->user()?->tokenCan('dashboard')) {
            return response()->json([
                'message' => 'Sem permissao para criar paginas do site.',
            ], 403);
        }

        $page = SitePage::create($request->validated());

        return response()->json([
            'message' => 'Pagina criada com sucesso.',
            'page' => $page,
        ], 201);
    }

    public function update(UpdateSitePageRequest $request, SitePage $sitePage): JsonResponse
    {
        if (! $request->user()?->tokenCan('dashboard')) {
            return response()->json([
                'message' => 'Sem permissao para editar paginas do site.',
            ], 403);
        }

        $sitePage->update($request->validated());

        return response()->json([
            'message' => 'Pagina atualizada com sucesso.',
            'page' => $sitePage->fresh(),
        ]);
    }

    public function destroy(Request $request, SitePage $sitePage): JsonResponse
    {
        if (! $request->user()?->tokenCan('dashboard')) {
            return response()->json([
                'message' => 'Sem permissao para excluir paginas do site.',
            ], 403);
        }

        $reservedSlugs = ['home', 'sobre', 'youtube'];

        if (in_array($sitePage->slug, $reservedSlugs, true)) {
            return response()->json([
                'message' => 'As paginas principais do portal nao podem ser excluidas.',
            ], 422);
        }

        $sitePage->delete();

        return response()->json([
            'message' => 'Pagina excluida com sucesso.',
        ]);
    }
}
