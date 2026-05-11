<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreArticleRequest;
use App\Http\Requests\UpdateArticleRequest;
use App\Models\Article;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Str;
use Throwable;

class ArticleController extends Controller
{
    public function index(): JsonResponse
    {
        $articles = Article::query()
            ->with('author:id,name,email')
            ->latest()
            ->get();

        return response()->json($articles);
    }

    public function store(StoreArticleRequest $request): JsonResponse
    {
        if (! $request->user()?->tokenCan('dashboard')) {
            return response()->json([
                'message' => 'Voce nao tem permissao para publicar artigos.',
            ], 403);
        }

        $data = $request->safe()->except('image');

        if ($request->hasFile('image')) {
            $data['image_path'] = $this->storeImage($request->file('image'));
        }

        $article = $request->user()->articles()->create($data);

        return response()->json([
            'message' => 'Artigo criado com sucesso.',
            'article' => $article->load('author:id,name,email'),
        ], 201);
    }

    public function show(Article $article): JsonResponse
    {
        return response()->json($article->load('author:id,name,email'));
    }

    public function update(UpdateArticleRequest $request, Article $article): JsonResponse
    {
        if (! $request->user()?->tokenCan('dashboard')) {
            return response()->json([
                'message' => 'Voce nao tem permissao para alterar artigos.',
            ], 403);
        }

        if ($article->user_id !== $request->user()->id) {
            return response()->json([
                'message' => 'Voce nao tem permissao para alterar este artigo.',
            ], 403);
        }

        $data = $request->safe()->except('image', 'remove_image');

        if ($request->hasFile('image')) {
            $this->deleteImage($article->image_path);
            $data['image_path'] = $this->storeImage($request->file('image'));
        } elseif ($request->boolean('remove_image')) {
            $this->deleteImage($article->image_path);
            $data['image_path'] = null;
        }

        $article->update($data);

        return response()->json([
            'message' => 'Artigo atualizado com sucesso.',
            'article' => $article->load('author:id,name,email'),
        ]);
    }

    public function destroy(Article $article): JsonResponse
    {
        if (! request()->user()?->tokenCan('dashboard')) {
            return response()->json([
                'message' => 'Voce nao tem permissao para excluir artigos.',
            ], 403);
        }

        if ($article->user_id !== request()->user()->id) {
            return response()->json([
                'message' => 'Voce nao tem permissao para excluir este artigo.',
            ], 403);
        }

        $this->deleteImage($article->image_path);
        $article->delete();

        return response()->json([
            'message' => 'Artigo excluido com sucesso.',
        ]);
    }

    private function storeImage(UploadedFile $file): string
    {
        $directory = $this->publicUploadsPath();

        if (! is_dir($directory)) {
            mkdir($directory, 0755, true);
        }

        $basename = now()->format('YmdHis').'_' . Str::random(12);

        if ($this->canConvertToAvif($file)) {
            $filename = $basename . '.avif';
            $this->storeAsAvif($file, $directory . DIRECTORY_SEPARATOR . $filename);

            return 'uploads/articles/' . $filename;
        }

        $extension = $file->getClientOriginalExtension() ?: 'jpg';
        $filename = $basename . '.' . strtolower($extension);
        $file->move($directory, $filename);

        return 'uploads/articles/' . $filename;
    }

    private function canConvertToAvif(UploadedFile $file): bool
    {
        return function_exists('imageavif')
            && function_exists('imagecreatefromstring')
            && str_starts_with((string) $file->getMimeType(), 'image/');
    }

    private function storeAsAvif(UploadedFile $file, string $destination): void
    {
        $contents = file_get_contents($file->getRealPath());

        if ($contents === false) {
            throw new \RuntimeException('Nao foi possivel ler o arquivo de imagem enviado.');
        }

        $image = imagecreatefromstring($contents);

        if ($image === false) {
            throw new \RuntimeException('Nao foi possivel processar a imagem enviada.');
        }

        imagealphablending($image, true);
        imagesavealpha($image, true);

        try {
            if (! imageavif($image, $destination, 55)) {
                throw new \RuntimeException('Nao foi possivel converter a imagem para AVIF.');
            }
        } catch (Throwable $exception) {
            imagedestroy($image);
            throw $exception;
        }

        imagedestroy($image);
    }

    private function deleteImage(?string $imagePath): void
    {
        if (! $imagePath) {
            return;
        }

        $fullPath = $this->publicRootPath() . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $imagePath);

        if (is_file($fullPath)) {
            unlink($fullPath);
        }
    }

    private function publicUploadsPath(): string
    {
        return $this->publicRootPath() . DIRECTORY_SEPARATOR . 'uploads' . DIRECTORY_SEPARATOR . 'articles';
    }

    private function publicRootPath(): string
    {
        $documentRoot = $_SERVER['DOCUMENT_ROOT'] ?? null;

        if (is_string($documentRoot) && $documentRoot !== '' && is_dir($documentRoot)) {
            return rtrim($documentRoot, DIRECTORY_SEPARATOR);
        }

        return public_path();
    }
}
