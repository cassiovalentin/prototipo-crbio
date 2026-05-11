<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\GoogleLoginRequest;
use App\Http\Requests\LoginRequest;
use App\Http\Requests\RegisterRequest;
use App\Http\Requests\UpdateUserRequest;
use App\Models\User;
use App\Services\TotpService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class AuthController extends Controller
{
    private const TWO_FACTOR_CHALLENGE_PREFIX = 'two_factor_login:';
    private const TWO_FACTOR_CHALLENGE_TTL_SECONDS = 300;

    public function __construct(
        private readonly TotpService $totpService,
    ) {
    }

    public function register(RegisterRequest $request): JsonResponse
    {
        if (! $request->user()?->tokenCan('dashboard')) {
            return response()->json([
                'message' => 'Sua conta nao tem permissao para criar usuarios.',
            ], 403);
        }

        $user = User::create([
            ...$request->validated(),
            'auth_provider' => 'local',
            'can_access_dashboard' => true,
            'two_factor_enabled' => false,
        ]);

        return response()->json([
            'message' => 'Usuario criado com sucesso.',
            'user' => $user,
        ], 201);
    }

    public function adminUsers(): JsonResponse
    {
        if (! request()->user()?->tokenCan('dashboard')) {
            return response()->json([
                'message' => 'Sem permissao para listar usuarios administrativos.',
            ], 403);
        }

        $users = User::query()
            ->where('can_access_dashboard', true)
            ->latest()
            ->get();

        return response()->json($users);
    }

    public function login(LoginRequest $request): JsonResponse
    {
        $credentials = $request->validated();
        $user = User::where('email', $credentials['email'])->first();

        if (! $user || ! Hash::check($credentials['password'], $user->password)) {
            return response()->json([
                'message' => 'Credenciais invalidas.',
            ], 401);
        }

        if (! $user->can_access_dashboard) {
            return response()->json([
                'message' => 'Esta conta nao tem acesso ao painel administrativo.',
            ], 403);
        }

        if ($user->two_factor_enabled && $user->two_factor_secret) {
            $challengeToken = Str::uuid()->toString();

            Cache::put(
                $this->challengeCacheKey($challengeToken),
                ['user_id' => $user->id],
                now()->addSeconds(self::TWO_FACTOR_CHALLENGE_TTL_SECONDS),
            );

            return response()->json([
                'message' => 'Segundo fator necessario para concluir o login.',
                'requires_two_factor' => true,
                'challenge_token' => $challengeToken,
            ]);
        }

        return $this->issueDashboardToken($user, 'Login realizado com sucesso.');
    }

    public function verifyTwoFactorLogin(Request $request): JsonResponse
    {
        $data = $request->validate([
            'challenge_token' => ['required', 'string'],
            'code' => ['required', 'string'],
        ]);

        $challenge = Cache::get($this->challengeCacheKey($data['challenge_token']));

        if (! is_array($challenge) || ! isset($challenge['user_id'])) {
            return response()->json([
                'message' => 'Desafio de segundo fator expirado ou invalido.',
            ], 422);
        }

        $user = User::find($challenge['user_id']);

        if (! $user || ! $user->two_factor_enabled || ! $user->two_factor_secret) {
            Cache::forget($this->challengeCacheKey($data['challenge_token']));

            return response()->json([
                'message' => 'Nao foi possivel validar o segundo fator desta conta.',
            ], 422);
        }

        if (! $this->totpService->verifyCode($user->two_factor_secret, $data['code'])) {
            return response()->json([
                'message' => 'Codigo de segundo fator invalido.',
            ], 422);
        }

        Cache::forget($this->challengeCacheKey($data['challenge_token']));

        return $this->issueDashboardToken($user, 'Login realizado com sucesso.');
    }

    public function googleLogin(GoogleLoginRequest $request): JsonResponse
    {
        $googleClientId = (string) config('services.google.client_id');

        if ($googleClientId === '') {
            return response()->json([
                'message' => 'Google Client ID nao configurado no servidor.',
            ], 500);
        }

        $response = Http::timeout(10)->get('https://oauth2.googleapis.com/tokeninfo', [
            'id_token' => $request->validated('credential'),
        ]);

        if (! $response->ok()) {
            return response()->json([
                'message' => 'Nao foi possivel validar o login com Google.',
            ], 401);
        }

        $payload = $response->json();

        if (($payload['aud'] ?? null) !== $googleClientId) {
            return response()->json([
                'message' => 'O token do Google nao pertence a esta aplicacao.',
            ], 401);
        }

        if (($payload['email_verified'] ?? 'false') !== 'true') {
            return response()->json([
                'message' => 'A conta do Google precisa ter e-mail verificado para comentar.',
            ], 422);
        }

        $googleId = (string) ($payload['sub'] ?? '');
        $email = (string) ($payload['email'] ?? '');

        if ($googleId === '' || $email === '') {
            return response()->json([
                'message' => 'Os dados do Google vieram incompletos.',
            ], 422);
        }

        $user = User::query()
            ->where('google_id', $googleId)
            ->orWhere('email', $email)
            ->first();

        if ($user && $user->can_access_dashboard && $user->auth_provider !== 'google') {
            return response()->json([
                'message' => 'Este e-mail ja esta vinculado a uma conta administrativa.',
            ], 409);
        }

        $user = User::updateOrCreate(
            ['email' => $email],
            [
                'name' => (string) ($payload['name'] ?? 'Leitor do site'),
                'auth_provider' => 'google',
                'google_id' => $googleId,
                'avatar_url' => $payload['picture'] ?? null,
                'can_access_dashboard' => $user?->can_access_dashboard ?? false,
                'password' => Str::password(32),
            ],
        );

        $token = $user->createToken('google-comment-token', ['comments'])->plainTextToken;

        return response()->json([
            'message' => 'Login com Google realizado com sucesso.',
            'user' => $user,
            'token' => $token,
        ]);
    }

    public function twoFactorStatus(Request $request): JsonResponse
    {
        $user = $request->user();

        if (! $user?->tokenCan('dashboard')) {
            return response()->json([
                'message' => 'Sem permissao para acessar a configuracao de segundo fator.',
            ], 403);
        }

        return response()->json([
            'enabled' => (bool) $user->two_factor_enabled,
            'has_secret' => ! empty($user->two_factor_secret),
        ]);
    }

    public function updateUser(UpdateUserRequest $request, User $user): JsonResponse
    {
        if (! $request->user()?->tokenCan('dashboard')) {
            return response()->json([
                'message' => 'Sem permissao para editar usuarios.',
            ], 403);
        }

        if (! $user->can_access_dashboard) {
            return response()->json([
                'message' => 'Somente usuarios administrativos podem ser editados por esta rota.',
            ], 422);
        }

        $data = $request->validated();

        if (array_key_exists('password', $data) && empty($data['password'])) {
            unset($data['password']);
        }

        $user->update($data);

        return response()->json([
            'message' => 'Usuario atualizado com sucesso.',
            'user' => $user->fresh(),
        ]);
    }

    public function destroyUser(Request $request, User $user): JsonResponse
    {
        if (! $request->user()?->tokenCan('dashboard')) {
            return response()->json([
                'message' => 'Sem permissao para excluir usuarios.',
            ], 403);
        }

        if (! $user->can_access_dashboard) {
            return response()->json([
                'message' => 'Somente usuarios administrativos podem ser excluidos por esta rota.',
            ], 422);
        }

        if ($request->user()?->id === $user->id) {
            return response()->json([
                'message' => 'Voce nao pode excluir a propria conta em uso.',
            ], 422);
        }

        $user->tokens()->delete();
        $user->delete();

        return response()->json([
            'message' => 'Usuario excluido com sucesso.',
        ]);
    }

    public function startTwoFactorSetup(Request $request): JsonResponse
    {
        $user = $request->user();

        if (! $user?->tokenCan('dashboard')) {
            return response()->json([
                'message' => 'Sem permissao para configurar segundo fator.',
            ], 403);
        }

        $secret = $this->totpService->generateSecret();

        $user->forceFill([
            'two_factor_secret' => $secret,
            'two_factor_enabled' => false,
        ])->save();

        return response()->json([
            'message' => 'Chave de segundo fator gerada. Adicione-a ao seu aplicativo autenticador e confirme com um codigo.',
            'secret' => $secret,
            'otpauth_url' => $this->totpService->provisioningUri($secret, $user->email),
            'enabled' => false,
        ]);
    }

    public function confirmTwoFactorSetup(Request $request): JsonResponse
    {
        $data = $request->validate([
            'code' => ['required', 'string'],
        ]);

        $user = $request->user();

        if (! $user?->tokenCan('dashboard')) {
            return response()->json([
                'message' => 'Sem permissao para configurar segundo fator.',
            ], 403);
        }

        if (! $user->two_factor_secret) {
            return response()->json([
                'message' => 'Nenhuma chave de segundo fator foi iniciada para esta conta.',
            ], 422);
        }

        if (! $this->totpService->verifyCode($user->two_factor_secret, $data['code'])) {
            return response()->json([
                'message' => 'Codigo de segundo fator invalido.',
            ], 422);
        }

        $user->forceFill([
            'two_factor_enabled' => true,
        ])->save();

        return response()->json([
            'message' => 'Segundo fator ativado com sucesso.',
            'enabled' => true,
        ]);
    }

    public function disableTwoFactor(Request $request): JsonResponse
    {
        $user = $request->user();

        if (! $user?->tokenCan('dashboard')) {
            return response()->json([
                'message' => 'Sem permissao para desativar segundo fator.',
            ], 403);
        }

        $user->forceFill([
            'two_factor_secret' => null,
            'two_factor_enabled' => false,
        ])->save();

        return response()->json([
            'message' => 'Segundo fator desativado com sucesso.',
            'enabled' => false,
        ]);
    }

    public function logout(): JsonResponse
    {
        $user = request()->user();
        $user?->currentAccessToken()?->delete();

        return response()->json([
            'message' => 'Logout realizado com sucesso.',
        ]);
    }

    private function challengeCacheKey(string $challengeToken): string
    {
        return self::TWO_FACTOR_CHALLENGE_PREFIX . $challengeToken;
    }

    private function issueDashboardToken(User $user, string $message): JsonResponse
    {
        $token = $user->createToken('dashboard-token', ['dashboard'])->plainTextToken;

        return response()->json([
            'message' => $message,
            'user' => $user,
            'token' => $token,
        ]);
    }
}
