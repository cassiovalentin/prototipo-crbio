<?php

use App\Http\Controllers\Api\ArticleController;
use App\Http\Controllers\Api\AnalyticsController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CommentController;
use App\Http\Controllers\Api\ContactMessageController;
use App\Http\Controllers\Api\SitePageController;
use App\Http\Controllers\Api\SiteAssetController;
use Illuminate\Support\Facades\Route;

Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:admin-auth');
Route::post('/login/2fa', [AuthController::class, 'verifyTwoFactorLogin'])->middleware('throttle:admin-auth');
Route::post('/google/login', [AuthController::class, 'googleLogin']);
Route::post('/analytics/page-view', [AnalyticsController::class, 'track']);
Route::post('/contact-messages', [ContactMessageController::class, 'store']);

Route::get('/articles', [ArticleController::class, 'index']);
Route::get('/articles/{article}', [ArticleController::class, 'show']);
Route::get('/articles/{article}/comments', [CommentController::class, 'index']);
Route::get('/site-pages/navigation', [SitePageController::class, 'navigation']);
Route::get('/site-pages/{slug}', [SitePageController::class, 'show']);

Route::middleware('auth:sanctum')->group(function (): void {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::post('/articles/{article}/comments', [CommentController::class, 'store']);

    Route::middleware('ability:dashboard')->group(function (): void {
        Route::get('/users', [AuthController::class, 'adminUsers']);
        Route::post('/register', [AuthController::class, 'register']);
        Route::put('/users/{user}', [AuthController::class, 'updateUser']);
        Route::delete('/users/{user}', [AuthController::class, 'destroyUser']);
        Route::get('/admin/two-factor', [AuthController::class, 'twoFactorStatus']);
        Route::post('/admin/two-factor/setup', [AuthController::class, 'startTwoFactorSetup']);
        Route::post('/admin/two-factor/confirm', [AuthController::class, 'confirmTwoFactorSetup']);
        Route::delete('/admin/two-factor', [AuthController::class, 'disableTwoFactor']);
        Route::post('/articles', [ArticleController::class, 'store']);
        Route::put('/articles/{article}', [ArticleController::class, 'update']);
        Route::delete('/articles/{article}', [ArticleController::class, 'destroy']);
        Route::get('/admin/site-pages', [SitePageController::class, 'index']);
        Route::post('/admin/site-pages', [SitePageController::class, 'store']);
        Route::put('/admin/site-pages/{sitePage}', [SitePageController::class, 'update']);
        Route::delete('/admin/site-pages/{sitePage}', [SitePageController::class, 'destroy']);
        Route::get('/comments', [CommentController::class, 'adminIndex']);
        Route::delete('/comments/{comment}', [CommentController::class, 'destroy']);
        Route::get('/admin/analytics', [AnalyticsController::class, 'summary']);
        Route::get('/contact-messages', [ContactMessageController::class, 'index']);
        Route::get('/admin/site-assets', [SiteAssetController::class, 'index']);
        Route::post('/admin/site-assets', [SiteAssetController::class, 'store']);
        Route::delete('/admin/site-assets/{siteAsset}', [SiteAssetController::class, 'destroy']);
    });
});
