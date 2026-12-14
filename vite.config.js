import { defineConfig } from 'vite';
import laravel from 'laravel-vite-plugin';
import vue from '@vitejs/plugin-vue';
import i18n from 'laravel-vue-i18n/vite';
import fs from 'node:fs';
import path from 'node:path';

const mockSetting = {
    id: 1,
    software_name: 'GamesPix',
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
    initial_bonus: 100,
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

const originaisGames = [
    { id: 17, provider_id: 3, game_name: 'Mines', game_code: 'mg-mines', cover: 'ProftGames/ORIGINAIS_mg-mines.png', distribution: 'proftgames', status: 1, views: 9100, is_featured: 1, show_home: 1, provider: originaisProvider },
    { id: 18, provider_id: 3, game_name: 'Crash', game_code: 'mg-crash', cover: 'ProftGames/ORIGINAIS_mg-crash.png', distribution: 'proftgames', status: 1, views: 8400, is_featured: 1, show_home: 1, provider: originaisProvider },
    { id: 19, provider_id: 3, game_name: 'Double', game_code: 'mg-double', cover: 'ProftGames/ORIGINAIS_mg-double.png', distribution: 'proftgames', status: 1, views: 7600, is_featured: 0, show_home: 1, provider: originaisProvider },
    { id: 20, provider_id: 3, game_name: 'Plinko', game_code: 'mg-plinko', cover: 'ProftGames/ORIGINAIS_mg-plinko.png', distribution: 'proftgames', status: 1, views: 7200, is_featured: 0, show_home: 1, provider: originaisProvider },
    { id: 21, provider_id: 3, game_name: 'Dice', game_code: 'mg-dice', cover: 'ProftGames/ORIGINAIS_mg-dice.png', distribution: 'proftgames', status: 1, views: 6500, is_featured: 0, show_home: 1, provider: originaisProvider },
    { id: 22, provider_id: 3, game_name: 'Roulette', game_code: 'mg-roulette', cover: 'ProftGames/ORIGINAIS_mg-roulette.png', distribution: 'proftgames', status: 1, views: 6200, is_featured: 0, show_home: 1, provider: originaisProvider },
];

const allGamesList = [...pgSoftGames, ...pragmaticGames, ...originaisGames];

function previewSpaPlugin() {
    return {
        name: 'preview-spa-plugin',
        configureServer(server) {
            server.middlewares.use((req, res, next) => {
                const url = (req.url || '').split('?')[0];

                if (url === '/suitpay/consult-status-transaction') {
                    res.setHeader('Content-Type', 'application/json');
                    return res.end(JSON.stringify({ status: 'pendente' }));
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
                                { id: 4, name: 'Originais', slug: 'originais', image: 'ProftGames/ORIGINAIS_mg-mines.png' },
                            ]
                        }));
                    }

                    if (url.includes('/games/single/')) {
                        const parts = url.split('/');
                        const slugOrId = parts[parts.length - 1];
                        const targetGame = allGamesList.find(g => String(g.id) === String(slugOrId) || String(g.game_code) === String(slugOrId)) || allGamesList[0];
                        const provCode = targetGame.provider_id === 2 ? 'PRAGMATICGS' : (targetGame.provider_id === 3 ? 'ORIGINAIS' : 'PG10GAMES');
                        const realLaunchUrl = 'https://proftgames.com/gateway.php?provider=' + encodeURIComponent(provCode) + '&game=' + encodeURIComponent(targetGame.game_code) + '&token=d5856ba7470eab6b85cb1b3fce4580d229e222da18e3fb74&lang=pt&currency=BRL';
                        return res.end(JSON.stringify({
                            game: targetGame,
                            gameUrl: realLaunchUrl,
                            status: true
                        }));
                    }
                    if (url.includes('/games/all')) {
                        return res.end(JSON.stringify({
                            providers: [
                                { ...pgSoftProvider, games: pgSoftGames },
                                { ...pragmaticProvider, games: pragmaticGames },
                                { ...originaisProvider, games: originaisGames },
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
