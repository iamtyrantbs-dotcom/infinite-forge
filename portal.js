// 3-Game Portal Switcher (Raibos Simulator / Infinite Forge / Raibos's RNG)
(function () {
    'use strict';

    const GAMES = [
        {
            id: 'raibos',
            label: '🌌 라이보스',
            title: 'Raibos Simulator',
            renderUrl: 'https://raibos-simulator.onrender.com/',
            localUrl: '../raibos-simulator/public/index.html'
        },
        {
            id: 'forge',
            label: '🔨 대장간',
            title: 'Infinite Forge: 전설의 대장간',
            renderUrl: 'https://infinite-forge.onrender.com/',
            localUrl: '../infinite-forge/index.html'
        },
        {
            id: 'rng',
            label: '✨ 별지기',
            title: "Raibos's RNG: 별지기",
            renderUrl: 'https://raibos-rng.onrender.com/',
            localUrl: '../sols-rng-web/index.html'
        }
    ];

    function initPortalNav() {
        const nav = document.getElementById('game-portal-nav');
        if (!nav) return;

        const currentId = nav.getAttribute('data-current') || 'forge';
        const isFile = window.location.protocol === 'file:';

        nav.innerHTML = GAMES.map(game => {
            const isCurrent = game.id === currentId;
            const href = isFile ? game.localUrl : game.renderUrl;
            if (isCurrent) {
                return `<span class="game-portal-tab active" aria-current="page" title="${game.title} (현재 게임)">${game.label}</span>`;
            }
            return `<a class="game-portal-tab" href="${href}" title="${game.title}로 이동">${game.label}</a>`;
        }).join('');
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initPortalNav);
    } else {
        initPortalNav();
    }
})();
