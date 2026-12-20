import { defineConfig } from 'vite';
import laravel from 'laravel-vite-plugin';
import vue from '@vitejs/plugin-vue';
import i18n from 'laravel-vue-i18n/vite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Carrega variáveis server-side (ex.: GLADEPAY_SECRET / GLADEPAY_WEBHOOK_SECRET) de .env / .env.local
// para process.env, usadas pelos handlers de /api no preview local. Não são expostas ao frontend.
(function loadServerEnv() {
    const configDir = path.dirname(fileURLToPath(import.meta.url));
    for (const file of ['.env.local', '.env']) {
        const envPath = path.resolve(configDir, file);
        if (!fs.existsSync(envPath)) continue;
        let content = '';
        try {
            content = fs.readFileSync(envPath, 'utf-8');
        } catch (e) {
            continue;
        }
        for (const line of content.split(/\r?\n/)) {
            const trimmed = line.trim();
            if (!trimmed || trimmed.startsWith('#')) continue;
            const idx = trimmed.indexOf('=');
            if (idx === -1) continue;
            const key = trimmed.slice(0, idx).trim();
            if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) continue;
            if (process.env[key] !== undefined) continue;
            let value = trimmed.slice(idx + 1).trim();
            if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
                value = value.slice(1, -1);
            }
            process.env[key] = value;
        }
    }
})();

const mockSetting = {
    id: 1,
    software_name: 'PlayCassino',
    software_description: 'Aposte com confiança no melhor cassino online com saques via PIX imediatos.',
    software_favicon: '01JNANKYEEM27MVWCWHK9Q5HVV.png',
    software_logo_white: '01JNANKYEEM27MVWCWHK9Q5HVV.png',
    software_logo_black: '01JNANKYEEM27MVWCWHK9Q5HVV.png',
    currency_code: 'BRL',
    decimal_format: 'dot',
    currency_position: 'left',
    prefix: 'R$',
    storage: 'local',
    min_deposit: 10,
    max_deposit: 10000,
    min_withdrawal: 20,
    max_withdrawal: 5000,
    initial_bonus: 0,
    suitpay_is_enable: 1,
    disable_spin: 0,
};

const pgSoftProvider = { id: 1, name: 'PGSOFT', code: 'PGSOFT', cover: null, status: 1 };
const pragmaticProvider = { id: 2, name: 'PRAGMATIC PLAY', code: 'PRAGMATICGS', cover: null, status: 1 };
const originaisProvider = { id: 3, name: 'ORIGINAIS', code: 'ORIGINAIS', cover: null, status: 1 };

const pgSoftGames = [
    { id: 1, provider_id: 1, game_name: 'Fortune Tiger', game_code: 'fortune-tiger', cover: 'ProftGames/PGSOFT_fortune-tiger.avif', distribution: 'proftgames', status: 1, views: 9800, is_featured: 1, show_home: 1, provider: pgSoftProvider },
    { id: 2, provider_id: 1, game_name: 'Fortune Ox', game_code: 'fortune-ox', cover: 'ProftGames/PGSOFT_fortune-ox.avif', distribution: 'proftgames', status: 1, views: 8700, is_featured: 1, show_home: 1, provider: pgSoftProvider },
    { id: 3, provider_id: 1, game_name: 'Fortune Rabbit', game_code: 'fortune-rabbit', cover: 'ProftGames/PGSOFT_fortune-rabbit.avif', distribution: 'proftgames', status: 1, views: 8200, is_featured: 1, show_home: 1, provider: pgSoftProvider },
    { id: 4, provider_id: 1, game_name: 'Fortune Dragon', game_code: 'fortune-dragon', cover: 'ProftGames/PGSOFT_fortune-dragon.avif', distribution: 'proftgames', status: 1, views: 7900, is_featured: 1, show_home: 1, provider: pgSoftProvider },
    { id: 5, provider_id: 1, game_name: 'Fortune Mouse', game_code: 'fortune-mouse', cover: 'ProftGames/PGSOFT_fortune-mouse.avif', distribution: 'proftgames', status: 1, views: 7100, is_featured: 1, show_home: 1, provider: pgSoftProvider },
    { id: 6, provider_id: 1, game_name: 'Ganesha Gold', game_code: 'ganesha-gold', cover: 'ProftGames/PGSOFT_ganesha-gold.avif', distribution: 'proftgames', status: 1, views: 6400, is_featured: 1, show_home: 1, provider: pgSoftProvider },
    { id: 7, provider_id: 1, game_name: 'Double Fortune', game_code: 'double-fortune', cover: 'ProftGames/PGSOFT_double-fortune.avif', distribution: 'proftgames', status: 1, views: 5800, is_featured: 0, show_home: 1, provider: pgSoftProvider },
    { id: 8, provider_id: 1, game_name: 'Bikini Paradise', game_code: 'bikini-paradise', cover: 'ProftGames/PGSOFT_bikini-paradise.avif', distribution: 'proftgames', status: 1, views: 5400, is_featured: 0, show_home: 1, provider: pgSoftProvider },
    { id: 9, provider_id: 1, game_name: 'Jungle Delight', game_code: 'jungle-delight', cover: 'ProftGames/PGSOFT_jungle-delight.avif', distribution: 'proftgames', status: 1, views: 5100, is_featured: 0, show_home: 1, provider: pgSoftProvider },
    { id: 10, provider_id: 1, game_name: 'Dragon Tiger Luck', game_code: 'dragon-tiger-luck', cover: 'ProftGames/PGSOFT_dragon-tiger-luck.avif', distribution: 'proftgames', status: 1, views: 4900, is_featured: 0, show_home: 1, provider: pgSoftProvider },
];

const pragmaticGames = [
    { id: 11, provider_id: 2, game_name: 'Gates of Olympus', game_code: 'vs20olympgate', cover: 'ProftGames/PRAGMATIC_PLAY_vs20olympgate.png', distribution: 'proftgames', status: 1, views: 9200, is_featured: 1, show_home: 1, provider: pragmaticProvider },
    { id: 12, provider_id: 2, game_name: 'Sweet Bonanza', game_code: 'vs20fruitsw', cover: 'ProftGames/PRAGMATIC_PLAY_vs20fruitsw.png', distribution: 'proftgames', status: 1, views: 8600, is_featured: 1, show_home: 1, provider: pragmaticProvider },
    { id: 13, provider_id: 2, game_name: 'Sugar Rush', game_code: 'vs20sugarrush', cover: 'ProftGames/PRAGMATIC_PLAY_vs20sugarrush.png', distribution: 'proftgames', status: 1, views: 7800, is_featured: 0, show_home: 1, provider: pragmaticProvider },
    { id: 14, provider_id: 2, game_name: 'Big Bass Bonanza', game_code: 'vs10bbbonanza', cover: 'ProftGames/PRAGMATIC_PLAY_vs10bbbonanza.png', distribution: 'proftgames', status: 1, views: 7400, is_featured: 0, show_home: 1, provider: pragmaticProvider },
    { id: 15, provider_id: 2, game_name: 'The Dog House', game_code: 'vs20doghouse', cover: 'ProftGames/PRAGMATIC_PLAY_vs20doghouse.png', distribution: 'proftgames', status: 1, views: 6900, is_featured: 0, show_home: 1, provider: pragmaticProvider },
    { id: 16, provider_id: 2, game_name: 'Starlight Princess', game_code: 'vs20starlight', cover: 'ProftGames/PRAGMATIC_PLAY_vs20starlight.png', distribution: 'proftgames', status: 1, views: 6700, is_featured: 0, show_home: 1, provider: pragmaticProvider },
];

const allGamesList = [...pgSoftGames, ...pragmaticGames];

function previewSpaPlugin() {
    const serverlessRoutes = {
        '/api/admin/adjust_balance': './api/admin/adjust_balance.js',
        '/api/admin/seed_admin': './api/admin/seed_admin.js',
        '/api/admin/retention/overview': './api/admin/retention/overview.js',
        '/api/admin/retention/settings': './api/admin/retention/settings.js',
        '/api/admin/retention/prizes': './api/admin/retention/prizes.js',
        '/api/admin/retention/daily-bonus': './api/admin/retention/daily-bonus.js',
        '/api/admin/retention/spins': './api/admin/retention/spins.js',
        '/api/admin/retention/physical-prizes': './api/admin/retention/physical-prizes.js',
        '/api/admin/retention/bonus-ledger': './api/admin/retention/bonus-ledger.js',
        '/api/admin/retention/daily-bonus-claims': './api/admin/retention/daily-bonus-claims.js',
        '/api/games/launch': './api/games/launch.js',
        '/api/deposits/create': './api/deposits/create.js',
        '/api/deposits/status': './api/deposits/status.js',
        '/api/webhooks/gladepay': './api/webhooks/gladepay.js',
        '/api/gold_api/user_balance': './api/gold_api/user_balance.js',
        '/api/gold_api/game_callback': './api/gold_api/game_callback.js',
        '/gold_api/user_balance': './api/gold_api/user_balance.js',
        '/gold_api/game_callback': './api/gold_api/game_callback.js',
    };

    return {
        name: 'preview-spa-plugin',
        configureServer(server) {
            if (!process.env.GLADEPAY_SECRET) {
                console.warn('[GladePay] GLADEPAY_SECRET não encontrado (nem em .env/.env.local nem no ambiente). A geração de PIX responderá 500 até configurar.');
            }
            server.middlewares.use(async (req, res, next) => {
                const rawUrl = req.url || '';
                const [url, queryStr] = rawUrl.split('?');

                if (url === '/suitpay/consult-status-transaction') {
                    res.setHeader('Content-Type', 'application/json');
                    return res.end(JSON.stringify({ status: 'pendente' }));
                }

                // Execute real Vercel serverless handlers locally in Vite preview
                if (serverlessRoutes[url]) {
                    try {
                        const mod = await import(serverlessRoutes[url] + '?t=' + Date.now());
                        req.query = Object.fromEntries(new URLSearchParams(queryStr || ''));
                        if (req.method === 'POST' || req.method === 'PUT') {
                            const chunks = [];
                            for await (const chunk of req) chunks.push(chunk);
                            const rawBody = Buffer.concat(chunks).toString('utf-8');
                            req.rawBody = rawBody;
                            try {
                                req.body = rawBody ? JSON.parse(rawBody) : {};
                            } catch {
                                req.body = rawBody;
                            }
                        } else {
                            req.body = {};
                        }
                        res.status = (code) => {
                            res.statusCode = code;
                            return res;
                        };
                        res.json = (payload) => {
                            res.setHeader('Content-Type', 'application/json');
                            res.end(JSON.stringify(payload));
                            return res;
                        };
                        return await mod.default(req, res);
                    } catch (err) {
                        console.error('[Vite Serverless Handler Error]:', err);
                        res.statusCode = 500;
                        res.setHeader('Content-Type', 'application/json');
                        return res.end(JSON.stringify({ status: false, error: err.message }));
                    }
                }

                // Bypass other ProftGames endpoints so they are not hijacked by Vite middleware
                if (url.includes('/games/launch') || url.includes('/gold_api') || url.includes('/proftgames')) {
                    return next();
                }

                // Mock API endpoints for Vite preview environment
                if (url.startsWith('/api/')) {
                    res.setHeader('Content-Type', 'application/json');

                    if (url.includes('/settings/data') || url === '/api/settings') {
                        return res.end(JSON.stringify({ setting: mockSetting }));
                    }

                    if (url.includes('/settings/banners') || url.includes('/banners')) {
                        return res.end(JSON.stringify({
                            banners: [
                                { id: 1, image: '01JNAP0R343RKW3A0EEMCCEQN1.jpg', type: 'carousel', description: 'Banner Principal 1', link: '#' },
                                { id: 2, image: '01JNAP18JB8Q78JB9NN7KYKCA6.jpg', type: 'carousel', description: 'Banner Principal 2', link: '#' },
                                { id: 3, image: '01JNAP1QXK77NK48ZMVFDZ2EVX.jpg', type: 'home', description: 'Promoção 1', link: '#' },
                                { id: 4, image: '01JNAP24CQ6YEY225XAEF71M1J.jpg', type: 'home', description: 'Promoção 2', link: '#' },
                                { id: 5, image: '01JNAP0R343RKW3A0EEMCCEQN1.jpg', type: 'home', description: 'Promoção 3', link: '#' },
                            ]
                        }));
                    }

                    if (url.includes('/categories')) {
                        return res.end(JSON.stringify({
                            categories: [
                                { id: 1, name: 'Fortune Tiger', slug: 'fortune-tiger', image: 'ProftGames/PGSOFT_fortune-tiger.avif' },
                                { id: 2, name: 'Slots PG Soft', slug: 'slots', image: 'ProftGames/PGSOFT_fortune-ox.avif' },
                                { id: 3, name: 'Pragmatic Play', slug: 'pragmatic', image: 'ProftGames/PRAGMATIC_PLAY_vs20olympgate.png' },
                            ]
                        }));
                    }

                    if (url.includes('/games/single/')) {
                        return next();
                    }
                    if (url.includes('/games/all')) {
                        return res.end(JSON.stringify({
                            providers: [
                                { ...pgSoftProvider, games: pgSoftGames },
                                { ...pragmaticProvider, games: pragmaticGames },
                            ]
                        }));
                    }

                    if (url.includes('/featured/games')) {
                        return res.end(JSON.stringify({
                            featured_games: allGamesList.filter((g) => g.is_featured === 1)
                        }));
                    }

                    if (url.includes('/casinos/games') || url.includes('/search/games')) {
                        return res.end(JSON.stringify({
                            games: {
                                data: allGamesList,
                                current_page: 1,
                                last_page: 1,
                                total: allGamesList.length,
                            }
                        }));
                    }

                    if (url.includes('/missions')) {
                        return res.end(JSON.stringify({ missions: [] }));
                    }

                    if (url.includes('/roulette')) {
                        return res.end(JSON.stringify({ spins: 0, free_spins: [] }));
                    }

                    if (url.includes('/auth/verify') || url.includes('/profile')) {
                        res.statusCode = 401;
                        return res.end(JSON.stringify({ message: 'Unauthenticated.' }));
                    }

                    return res.end(JSON.stringify({}));
                }

                // Intercept HTML navigation and root so laravel-vite-plugin doesn't block the preview
                if (url === '/' || url === '/index.html' || (!url.includes('.') && req.headers.accept?.includes('text/html'))) {
                    const htmlPath = path.resolve(__dirname, 'index.html');
                    if (fs.existsSync(htmlPath)) {
                        const html = fs.readFileSync(htmlPath, 'utf-8');
                        res.statusCode = 200;
                        res.setHeader('Content-Type', 'text/html');
                        return res.end(html);
                    }
                }

                next();
            });
        }
    };
}

export default defineConfig({
    publicDir: 'public',
    build: {
        outDir: 'dist',
        emptyOutDir: true,
        rollupOptions: {
            input: 'index.html',
        },
    },
    plugins: [
        previewSpaPlugin(),
        vue({
            template: {
                base: null,
                includeAbsolute: false
            }
        }),
        i18n(),
    ],
    resolve: {
        alias: {
            '@': path.resolve(__dirname, 'resources/js'),
        }
    }
});
