// Infinite Forge: Spotlight & Interactive Tutorial System
(function () {
    'use strict';

    const TUT_STORAGE_KEY = 'InfiniteForge_TutorialCompleted_v1';

    const tutorialManager = {
        step: 0,
        active: false,
        anvilHits: 0,
        steps: [
            {
                avatar: '🔨',
                title: '1. 모루 두드리기 & 무기 단조',
                desc: '화면의 모루를 직접 클릭해 단조 게이지를 100%까지 채우면 무기가 완성됩니다. 게이지 아래의 자동 망치질을 켜면 손쉽게 연속 단조할 수 있습니다.',
                hint: '중앙의 모루를 3번 이상 직접 두드려 보세요! (0/3)',
                doneHint: '모루 타격 완료! 게이지를 채워 첫 무기를 완성해 보세요.',
                targetType: 'anvil',
                arrowPos: 'top',
                cardPos: 'right',
                tab: null
            },
            {
                avatar: '⚒️',
                title: '2. 시설 업그레이드',
                desc: '무기를 팔거나 분해해 모은 골드로 대장간 시설을 강화하세요. 망치질 힘, 자동 풀무, 광석 발견 확률, 품질 보너스를 영구적으로 올릴 수 있습니다.',
                hint: '시설 탭에서 골드에 맞는 업그레이드를 구매해 보세요!',
                targetId: 'tab-upgrades',
                arrowPos: 'left',
                cardPos: 'left-center',
                tab: 'tab-upgrades'
            },
            {
                avatar: '🎒',
                title: '3. 가방 장착 & 자동 분류',
                desc: '가방에서 가장 공격력이 높은 무기를 대표 무기로 장착하고, 아끼는 무기는 잠금 처리하세요. 자동 분류를 켜면 약한 무기를 즉시 골드로 분해합니다.',
                hint: '무기를 눌러 대표 무기로 장착하거나 자동 분류 조건을 설정해 보세요!',
                targetId: 'tab-inventory',
                arrowPos: 'left',
                cardPos: 'left-center',
                tab: 'tab-inventory'
            },
            {
                avatar: '💎',
                title: '4. 무기 강화 & 보석 소켓',
                desc: '강화 탭에서 무기를 강화해 공격력을 대폭 끌어올리세요. +5강마다 보석 소켓이 열리며, 보석을 가공해 장착하면 추가 능력치를 얻습니다.',
                hint: '+7강부터는 실패 시 단계가 하락하거나 초기화될 수 있으니 주의하세요!',
                targetId: 'tab-blacksmith',
                arrowPos: 'left',
                cardPos: 'left-center',
                tab: 'tab-blacksmith'
            },
            {
                avatar: '✨',
                title: '5. 고대 룬 각인',
                desc: '광석 50개를 사용해 무기에 고대 룬을 각인할 수 있습니다. 룬의 특수 효과는 대표 무기에 새겼을 때 발동하며, 목표 등급까지 자동 반복도 가능합니다.',
                hint: '룬 탭에서 대표 무기에 강력한 고대 룬을 새겨 보세요!',
                targetId: 'tab-runes',
                arrowPos: 'left',
                cardPos: 'left-center',
                tab: 'tab-runes'
            },
            {
                avatar: '📜',
                title: '6. 손님 의뢰 & 원정대 수입',
                desc: '의뢰 탭에서 손님의 주문을 완료하면 큰 보상을 얻습니다. 원정대 탭의 던전을 해금하면 게임을 꺼 둔 동안에도 골드와 광석이 자동으로 쌓입니다.',
                hint: '의뢰와 원정대를 활용해 골드와 광석 수급을 키워보세요!',
                targetId: 'tab-orders',
                arrowPos: 'left',
                cardPos: 'left-center',
                tab: 'tab-orders'
            },
            {
                avatar: '⚔️',
                title: '7. 실시간 보스 모험 & 도감',
                desc: '강한 무기를 장착했다면 모험 탭에서 보스에게 도전해 영구 관문 보상을 획득하세요. 도감 탭에서는 수집한 무기의 이야기와 도감 보너스를 볼 수 있습니다.',
                hint: '전투 조작: WASD 이동 / 스페이스 공격 / Shift 구르기 / E 검기!',
                targetId: 'tab-adventure',
                arrowPos: 'left',
                cardPos: 'left-center',
                tab: 'tab-adventure'
            }
        ],

        init() {
            const replayBtn = document.getElementById('tutorial-replay-btn');
            if (replayBtn) {
                replayBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    const menu = replayBtn.closest('details.menu');
                    if (menu) menu.removeAttribute('open');
                    this.start(true);
                });
            }

            const skipBtn = document.getElementById('tut-skip-btn');
            if (skipBtn) {
                skipBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    this.finish(true);
                });
            }

            const nextBtn = document.getElementById('tut-next-btn');
            if (nextBtn) {
                nextBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    this.next();
                });
            }

            const prevBtn = document.getElementById('tut-prev-btn');
            if (prevBtn) {
                prevBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    this.prev();
                });
            }

            const anvilBtn = document.getElementById('anvil-btn');
            if (anvilBtn) {
                anvilBtn.addEventListener('click', () => {
                    if (!this.active || this.step !== 0) return;
                    this.anvilHits++;
                    this.updateStep1Feedback();
                });
            }

            window.addEventListener('resize', () => {
                if (this.active) this.updatePositioning();
            });

            window.addEventListener('keydown', (e) => {
                if (e.key === 'Escape' && this.active && !this.isModalOrBattleOpen()) {
                    this.finish(true);
                }
            });

            // Auto-pause visual overlay during battle or cutscene
            const battleEl = document.getElementById('battle');
            const cutsceneEl = document.getElementById('cutscene-overlay');
            if (typeof MutationObserver !== 'undefined') {
                const syncVisibility = () => {
                    if (!this.active) return;
                    const hidden = this.isModalOrBattleOpen();
                    this.setOverlayVisible(!hidden);
                    if (!hidden) this.updatePositioning();
                };
                if (battleEl) new MutationObserver(syncVisibility).observe(battleEl, { attributes: true, attributeFilter: ['hidden'] });
                if (cutsceneEl) new MutationObserver(syncVisibility).observe(cutsceneEl, { attributes: true, attributeFilter: ['class'] });
            }

            const completed = localStorage.getItem(TUT_STORAGE_KEY);
            if (!completed) {
                const launchTutorial = () => {
                    setTimeout(() => {
                        if (!this.isModalOrBattleOpen()) this.start(false);
                    }, 300);
                };
                if (document.getElementById('game-loading-screen') && !window.__forgeLoadingDone) {
                    window.addEventListener('game-loading-done', launchTutorial, { once: true });
                } else {
                    launchTutorial();
                }
            } else {
                this.setOverlayVisible(false);
            }
        },

        isModalOrBattleOpen() {
            const battleEl = document.getElementById('battle');
            const cutsceneEl = document.getElementById('cutscene-overlay');
            return (battleEl && !battleEl.hidden) || (cutsceneEl && cutsceneEl.classList.contains('active'));
        },

        setOverlayVisible(visible) {
            const overlay = document.getElementById('tutorial-overlay');
            const spotlightSvg = document.getElementById('tutorial-spotlight-svg');
            const spotlightFrame = document.getElementById('tut-spotlight-frame');
            const arrowEl = document.getElementById('tut-floating-arrow');

            if (overlay) overlay.style.display = visible ? 'block' : 'none';
            if (spotlightSvg) spotlightSvg.style.display = visible ? 'block' : 'none';
            if (spotlightFrame) spotlightFrame.style.display = visible ? 'block' : 'none';
            if (arrowEl) arrowEl.style.display = visible ? 'flex' : 'none';
        },

        updateStep1Feedback() {
            const hintEl = document.getElementById('tut-hint-text');
            const calloutEl = document.getElementById('tut-target-hint');
            if (!hintEl || !calloutEl) return;
            const s = this.steps[0];
            if (this.anvilHits >= 3) {
                hintEl.textContent = s.doneHint;
                calloutEl.classList.add('done');
            } else {
                hintEl.textContent = `중앙의 모루를 3번 이상 직접 두드려 보세요! (${this.anvilHits}/3)`;
                calloutEl.classList.remove('done');
            }
        },

        start(force) {
            this.step = 0;
            this.anvilHits = force ? 0 : this.anvilHits;
            this.active = true;
            this.setOverlayVisible(!this.isModalOrBattleOpen());
            this.render();
        },

        next() {
            if (this.step < this.steps.length - 1) {
                this.step++;
                this.render();
            } else {
                this.finish(false);
            }
        },

        prev() {
            if (this.step > 0) {
                this.step--;
                this.render();
            }
        },

        finish(skipped) {
            this.active = false;
            localStorage.setItem(TUT_STORAGE_KEY, 'true');
            this.setOverlayVisible(false);
            this.clearInteractiveTarget();
            this.showDoneToast(skipped
                ? '튜토리얼을 건너뛰었습니다. 설정에서 언제든 다시 볼 수 있습니다.'
                : '튜토리얼 완료! 전설의 대장간을 만들어 보세요!');
        },

        showDoneToast(message) {
            const container = document.getElementById('toast-container');
            if (!container) return;
            while (container.childElementCount >= 3) container.firstElementChild.remove();
            const toast = document.createElement('div');
            toast.className = 'toast success';
            toast.textContent = message;
            container.appendChild(toast);
            setTimeout(() => toast.remove(), 3200);
        },

        clearInteractiveTarget() {
            document.querySelectorAll('.tutorial-interactive-target').forEach(el => {
                el.classList.remove('tutorial-interactive-target');
            });
        },

        render() {
            if (!this.active) return;
            const s = this.steps[this.step];
            if (!s) return;

            const titleEl = document.getElementById('tut-title');
            const descEl = document.getElementById('tut-desc');
            const hintEl = document.getElementById('tut-hint-text');
            const calloutEl = document.getElementById('tut-target-hint');
            const avatarEl = document.getElementById('tut-step-icon');
            const badgeEl = document.getElementById('tut-step-badge');
            const fillEl = document.getElementById('tut-progress-fill');
            const nextBtn = document.getElementById('tut-next-btn');
            const prevBtn = document.getElementById('tut-prev-btn');

            if (titleEl) titleEl.textContent = s.title;
            if (descEl) descEl.textContent = s.desc;
            if (calloutEl) calloutEl.classList.remove('done');
            if (this.step === 0) {
                this.updateStep1Feedback();
            } else if (hintEl) {
                hintEl.textContent = s.hint;
            }
            if (avatarEl) avatarEl.textContent = s.avatar;
            if (badgeEl) badgeEl.textContent = `${this.step + 1} / ${this.steps.length}`;
            if (fillEl) fillEl.style.width = `${((this.step + 1) / this.steps.length) * 100}%`;

            if (prevBtn) {
                prevBtn.style.display = this.step > 0 ? 'inline-flex' : 'none';
            }
            if (nextBtn) {
                const isLast = this.step === this.steps.length - 1;
                nextBtn.innerHTML = isLast
                    ? '<span>완료 🎉</span>'
                    : '<span>다음</span> <span class="tut-btn-arrow">▶</span>';
            }

            if (s.tab) {
                const tabBtn = document.querySelector(`.tab-btn[data-tab="${s.tab}"]`);
                if (tabBtn) tabBtn.click();
            }

            this.clearInteractiveTarget();
            setTimeout(() => this.updatePositioning(), 50);
        },

        getTargetRect(s) {
            if (s.targetType === 'anvil') {
                const anvilBtn = document.getElementById('anvil-btn');
                const btnRect = anvilBtn ? anvilBtn.getBoundingClientRect() : null;
                if (window.ForgeScene && typeof window.ForgeScene.anvilAt === 'function') {
                    const at = window.ForgeScene.anvilAt();
                    if (at && isFinite(at.x) && isFinite(at.y) && at.x > 0 && at.y > 0) {
                        const halfW = window.innerWidth <= 820 ? 90 : 120;
                        const topOff = window.innerWidth <= 820 ? 95 : 120;
                        const botOff = window.innerWidth <= 820 ? 48 : 65;
                        const left = Math.max(8, at.x - halfW);
                        const top = Math.max(8, at.y - topOff);
                        const right = Math.min(window.innerWidth - 8, at.x + halfW);
                        const bottom = btnRect ? Math.min(btnRect.bottom + 8, at.y + botOff) : at.y + botOff;
                        return {
                            el: anvilBtn,
                            rect: { left, top, right, bottom, width: Math.max(80, right - left), height: Math.max(80, bottom - top) }
                        };
                    }
                }
                if (btnRect) return { el: anvilBtn, rect: btnRect };
            }

            if (s.targetId) {
                const el = document.getElementById(s.targetId);
                if (el) return { el, rect: el.getBoundingClientRect() };
            }
            return null;
        },

        updatePositioning() {
            if (!this.active || this.isModalOrBattleOpen()) return;
            const s = this.steps[this.step];
            if (!s) return;

            const targetInfo = this.getTargetRect(s);
            const holeRect = document.getElementById('tut-mask-hole');
            const frameEl = document.getElementById('tut-spotlight-frame');
            const arrowEl = document.getElementById('tut-floating-arrow');
            const cardEl = document.getElementById('tutorial-card');

            if (targetInfo && targetInfo.rect.width > 0 && targetInfo.rect.height > 0) {
                const { el, rect } = targetInfo;
                if (el) el.classList.add('tutorial-interactive-target');

                const padding = 8;
                const x = Math.max(0, rect.left - padding);
                const y = Math.max(0, rect.top - padding);
                const width = Math.min(window.innerWidth - x, rect.width + padding * 2);
                const height = Math.min(window.innerHeight - y, rect.height + padding * 2);

                if (holeRect) {
                    holeRect.setAttribute('x', x);
                    holeRect.setAttribute('y', y);
                    holeRect.setAttribute('width', width);
                    holeRect.setAttribute('height', height);
                }

                if (frameEl) {
                    frameEl.style.display = 'block';
                    frameEl.style.left = `${x}px`;
                    frameEl.style.top = `${y}px`;
                    frameEl.style.width = `${width}px`;
                    frameEl.style.height = `${height}px`;
                }

                if (arrowEl) {
                    arrowEl.style.display = 'flex';
                    const icon = arrowEl.querySelector('.tut-arrow-icon');
                    if (s.arrowPos === 'top') {
                        arrowEl.style.left = `${Math.max(10, Math.min(window.innerWidth - 46, rect.left + rect.width / 2 - 14))}px`;
                        arrowEl.style.top = `${Math.max(8, rect.top - 48)}px`;
                        if (icon) icon.textContent = '👇';
                    } else if (s.arrowPos === 'left' && window.innerWidth > 820) {
                        arrowEl.style.left = `${Math.max(8, rect.left - 44)}px`;
                        arrowEl.style.top = `${Math.max(12, Math.min(window.innerHeight - 50, rect.top + rect.height / 2 - 18))}px`;
                        if (icon) icon.textContent = '👉';
                    } else {
                        arrowEl.style.left = `${Math.max(10, Math.min(window.innerWidth - 46, rect.left + rect.width / 2 - 14))}px`;
                        arrowEl.style.top = `${Math.max(8, rect.top - 42)}px`;
                        if (icon) icon.textContent = '👇';
                    }
                }

                if (cardEl) {
                    const cardW = cardEl.offsetWidth || 410;
                    const cardH = cardEl.offsetHeight || 230;
                    const winW = window.innerWidth;
                    const winH = window.innerHeight;
                    cardEl.style.transform = 'none';

                    if (winW <= 820) {
                        const targetInTopHalf = (rect.top + rect.height / 2) < (winH / 2);
                        cardEl.style.left = '8px';
                        cardEl.style.top = targetInTopHalf
                            ? `${Math.max(8, winH - cardH - 10)}px`
                            : '8px';
                    } else if (s.cardPos === 'left-center') {
                        const leftPos = Math.max(16, rect.left - cardW - 56);
                        const topPos = Math.min(winH - cardH - 16, Math.max(64, rect.top + 12));
                        cardEl.style.left = `${leftPos}px`;
                        cardEl.style.top = `${topPos}px`;
                    } else if (s.cardPos === 'right') {
                        const rightPos = Math.min(winW - cardW - 16, Math.max(16, rect.right + 28));
                        const topPos = Math.min(winH - cardH - 16, Math.max(64, rect.top));
                        cardEl.style.left = `${rightPos}px`;
                        cardEl.style.top = `${topPos}px`;
                    } else {
                        cardEl.style.left = `${Math.round((winW - cardW) / 2)}px`;
                        cardEl.style.top = `${Math.max(16, winH - cardH - 20)}px`;
                    }
                }
            } else {
                if (holeRect) {
                    holeRect.setAttribute('width', 0);
                    holeRect.setAttribute('height', 0);
                }
                if (frameEl) frameEl.style.display = 'none';
                if (arrowEl) arrowEl.style.display = 'none';
                if (cardEl) {
                    cardEl.style.left = '50%';
                    cardEl.style.top = '50%';
                    cardEl.style.transform = 'translate(-50%, -50%)';
                }
            }
        }
    };

    window.tutorialManager = tutorialManager;

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => tutorialManager.init());
    } else {
        tutorialManager.init();
    }
})();
