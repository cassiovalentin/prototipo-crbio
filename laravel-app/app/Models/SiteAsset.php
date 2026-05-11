<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SiteAsset extends Model
{
    use HasFactory;

    protected $fillable = [
        'uploaded_by',
        'title',
        'original_name',
        'storage_path',
        'mime_type',
        'extension',
        'size_bytes',
        'asset_type',
    ];

    protected $appends = [
        'public_url',
    ];

    protected function casts(): array
    {
        return [
            'size_bytes' => 'integer',
        ];
    }

    public function uploader(): BelongsTo
    {
        return $this->belongsTo(User::class, 'uploaded_by');
    }

    public function getPublicUrlAttribute(): string
    {
        return asset($this->storage_path);
    }
}
