<?php

use App\Http\Controllers\Api\Games\GameController;
use Illuminate\Support\Facades\Route;

// ProftGames — Callback padrão: {callback_url}gold_api/user_balance e {callback_url}gold_api/game_callback
// Suporta /proftgames/gold_api/* ou direto /api/gold_api/*
Route::match(['get', 'post'], '/proftgames/gold_api/user_balance', [GameController::class, 'webhookProftGamesUserBalance']);
Route::match(['get', 'post'], '/proftgames/{key}/gold_api/user_balance', [GameController::class, 'webhookProftGamesUserBalance']);
Route::match(['get', 'post'], '/proftgames/gold_api/game_callback', [GameController::class, 'webhookProftGamesGameCallback']);
Route::match(['get', 'post'], '/proftgames/{key}/gold_api/game_callback', [GameController::class, 'webhookProftGamesGameCallback']);

// Rotas diretas com prefixo /api/gold_api (caso configurado na base do agente como https://dominio/api/)
Route::match(['get', 'post'], '/api/gold_api/user_balance', [GameController::class, 'webhookProftGamesUserBalance']);
Route::match(['get', 'post'], '/api/gold_api/game_callback', [GameController::class, 'webhookProftGamesGameCallback']);

// Capas dos jogos: só é chamada quando a imagem ainda não está em storage/app/public/ProftGames
Route::get('/storage/ProftGames/{file}', [GameController::class, 'proftGamesCoverImage'])->where('file', '[A-Za-z0-9_.\-]+');
