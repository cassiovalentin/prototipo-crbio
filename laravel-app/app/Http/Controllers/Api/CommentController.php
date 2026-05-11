<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreCommentRequest;
use App\Models\Article;
use App\Models\Comment;
use Illuminate\Http\JsonResponse;

class CommentController extends Controller
{
    public function index(Article $article): JsonResponse
    {
        $comments = $article->comments()
            ->with('author:id,name,avatar_url,auth_provider')
            ->latest()
            ->get();

        return response()->json($comments);
    }

    public function store(StoreCommentRequest $request, Article $article): JsonResponse
    {
        $user = $request->user();

        if (! $user || $user->auth_provider !== 'google' || ! $user->google_id) {
            return response()->json([
                'message' => 'Apenas usuarios autenticados com Google podem comentar.',
            ], 403);
        }

        $comment = $article->comments()->create([
            'user_id' => $user->id,
            'body' => $request->validated('body'),
        ]);

        return response()->json([
            'message' => 'Comentario publicado com sucesso.',
            'comment' => $comment->load('author:id,name,avatar_url,auth_provider'),
        ], 201);
    }

    public function adminIndex(): JsonResponse
    {
        $comments = Comment::query()
            ->with([
                'author:id,name,email,avatar_url,auth_provider',
                'article:id,title',
            ])
            ->latest()
            ->get();

        return response()->json($comments);
    }

    public function destroy(Comment $comment): JsonResponse
    {
        if (! request()->user()?->tokenCan('dashboard')) {
            return response()->json([
                'message' => 'Voce nao tem permissao para excluir comentarios.',
            ], 403);
        }

        $comment->delete();

        return response()->json([
            'message' => 'Comentario excluido com sucesso.',
        ]);
    }
}
