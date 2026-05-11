<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreSiteAssetRequest;
use App\Models\SiteAsset;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Throwable;

class SiteAssetController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        if (! $request->user()?->tokenCan('dashboard')) {
            return response()->json([
                'message' => 'Sem permissao para listar arquivos do site.',
            ], 403);
        }

        $assets = SiteAsset::query()
            ->with('uploader:id,name,email')
            ->latest()
            ->get();

        return response()->json($assets);
    }

    public function store(StoreSiteAssetRequest $request): JsonResponse
    {
        if (! $request->user()?->tokenCan('dashboard')) {
            return response()->json([
                'message' => 'Sem permissao para enviar arquivos para o site.',
            ], 403);
        }

        try {
            $file = $request->file('file');
            $originalName = $file->getClientOriginalName();
            $mimeType = $file->getClientMimeType() ?: $file->getMimeType() ?: 'application/octet-stream';
            $extension = strtolower($file->getClientOriginalExtension() ?: $file->extension() ?: '');
            $sizeBytes = $file->getSize() ?: 0;
            $assetType = $this->resolveAssetType($file);
            $storagePath = $this->storeFile($file);

            $asset = SiteAsset::create([
                'uploaded_by' => $request->user()->id,
                'title' => $request->string('title')->trim()->value() ?: pathinfo($originalName, PATHINFO_FILENAME),
                'original_name' => $originalName,
                'storage_path' => $storagePath,
                'mime_type' => $mimeType,
                'extension' => $extension,
                'size_bytes' => $sizeBytes,
                'asset_type' => $assetType,
            ]);
        } catch (Throwable $exception) {
            if (isset($storagePath)) {
                $this->deleteFile($storagePath);
            }

            Log::error('Falha ao enviar arquivo para a biblioteca do site.', [
                'message' => $exception->getMessage(),
                'exception' => $exception::class,
                'file_name' => isset($file) ? $file->getClientOriginalName() : null,
                'mime_type' => isset($file) ? ($file->getClientMimeType() ?: $file->getMimeType()) : null,
                'target_root' => $this->publicRootPath(),
            ]);

            return response()->json([
                'message' => 'Nao foi possivel enviar o arquivo. Verifique as permissoes da pasta public/uploads e o log do servidor.',
            ], 500);
        }

        return response()->json([
            'message' => 'Arquivo enviado com sucesso.',
            'asset' => $asset->load('uploader:id,name,email'),
        ], 201);
    }

    public function destroy(Request $request, SiteAsset $siteAsset): JsonResponse
    {
        if (! $request->user()?->tokenCan('dashboard')) {
            return response()->json([
                'message' => 'Sem permissao para remover arquivos do site.',
            ], 403);
        }

        $this->deleteFile($siteAsset->storage_path);
        $siteAsset->delete();

        return response()->json([
            'message' => 'Arquivo removido com sucesso.',
        ]);
    }

    private function storeFile(UploadedFile $file): string
    {
        $assetType = $this->resolveAssetType($file);
        $directory = $this->publicUploadsPath($assetType);

        if (! is_dir($directory) && ! mkdir($directory, 0755, true) && ! is_dir($directory)) {
            throw new \RuntimeException('Nao foi possivel preparar a pasta de uploads do site.');
        }

        $extension = strtolower($file->getClientOriginalExtension() ?: $file->extension() ?: 'bin');
        $filename = now()->format('YmdHis') . '_' . Str::random(14) . '.' . $extension;
        $file->move($directory, $filename);

        if (! is_file($directory . DIRECTORY_SEPARATOR . $filename)) {
            throw new \RuntimeException('O arquivo enviado nao foi gravado na pasta de destino.');
        }

        return 'uploads/library/' . $assetType . '/' . $filename;
    }

    private function resolveAssetType(UploadedFile $file): string
    {
        $mimeType = strtolower((string) ($file->getClientMimeType() ?: $file->getMimeType()));

        if (str_starts_with($mimeType, 'image/')) {
            return 'images';
        }

        if (str_starts_with($mimeType, 'video/')) {
            return 'videos';
        }

        return 'documents';
    }

    private function deleteFile(string $storagePath): void
    {
        $fullPath = $this->publicRootPath() . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $storagePath);

        if (is_file($fullPath)) {
            unlink($fullPath);
        }
    }

    private function publicUploadsPath(string $assetType): string
    {
        return $this->publicRootPath()
            . DIRECTORY_SEPARATOR . 'uploads'
            . DIRECTORY_SEPARATOR . 'library'
            . DIRECTORY_SEPARATOR . $assetType;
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
