// 인피니트 포지: 게임 규칙과 화면 갱신. 그림은 pixel.js가 맡는다.

(function () {
    'use strict';

    // ------------------------------------------------------------------------
    // 1. GAME STATE & PERSISTENCE SPECIFICATION
    // ------------------------------------------------------------------------

    const SAVE_KEY = 'InfiniteForge_SaveData_v2';

    const defaultState = {
        version: 2,
        gold: 0,
        ore: 20,
        flame: 0,
        hammerClicks: 0,
        totalWeaponsForged: 0,
        totalSalvages: 0,
        bestWeaponPower: 0,
        lastSaveTimestamp: Date.now(),

        // 제련 중인 상태
        isCraftingComplete: false,
        forgeProgress: 0,
        currentWeaponId: 'w_rusty_dagger',
        currentEnhancement: 0,
        currentQuality: 100,
        activeRuneId: null,

        // 인벤토리 & 장착
        inventory: [], // [{ uid, id, enhancement, quality, runeId, power, locked, gems: [], forgedAt }]
        equippedWeaponUid: null,
        maxInventorySlots: 30,

        // 보유 보석 인벤토리 (id -> 수량)
        gems: {
            gem_ruby: 0,
            gem_sapphire: 0,
            gem_emerald: 0,
            gem_topaz: 0,
            gem_diamond: 0
        },

        // 도감 해금 기록 (id -> { discovered: true, timesForged, maxEnhance, firstDiscoveredAt })
        codex: {},

        // 손님 의뢰
        orders: [],
        orderLevel: 0,

        // 대장간 시설 업그레이드 (id -> level)
        upgrades: {
            hammerPower: 0,
            anvilQuality: 0,
            bellowsSpeed: 0,
            oreMagnet: 0,
            qualityMastery: 0,
            enhancementLuck: 0,
            criticalStrike: 0,
            ancientWhisper: 0,
            celestialDestiny: 0,
            smithMastery: 0,
            safetyForge: 0,
            hyperCatalyst: 0,
            doubleStrike: 0,
            celestialBounty: 0,
            berserkOverdrive: 0,
            heroicVitality: 0,
            swiftStep: 0,
            greatSuccessAura: 0,
            infiniteSingularity: 0
        },

        // 던전 원정대 해금 (id -> level/unlocked)
        dungeons: {
            d_goblin_cave: 0,
            d_skeleton_crypt: 0,
            d_golem_sanctuary: 0,
            d_dragon_peak: 0,
            d_abyssal_rift: 0,
            d_celestial_citadel: 0,
            d_chrono_vortex: 0,
            d_astral_forge_ruins: 0,
            d_void_cathedral: 0,
            d_primordial_chaos_core: 0,
            d_infinity_overlord_realm: 0
        },

        // 시스템 설정
        settings: {
            autoHammer: false,
            sound: true,
            showCutscene: true, // 팝업 컷신 선택 보기 (기본 ON)
            showCraftToast: true // 장비 획득/제련 완료 알림 팝업 토글 (기본 ON)
        },

        // 스마트 자동 분류 필터 (Auto-Filter)
        autoFilter: {
            enabled: false,
            minTier: 'Rare',
            minQuality: 100,
            minEnhance: 0,
            minPower: 0
        },

        // 실시간 모험 (RPG 모드) 진행 상태
        adventure: {
            currentStage: 1,
            maxClearedStage: 0,
            earnedBuffs: [] // [5, 10, 15...]
        }
    };

    let state = JSON.parse(JSON.stringify(defaultState));

    // ------------------------------------------------------------------------
    // 2. HELPER FUNCTIONS & FORMATTERS
    // ------------------------------------------------------------------------

    function generateUID() {
        return 'wpn_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 8);
    }

    function formatNumber(num) {
        if (num === null || num === undefined || isNaN(num)) return '0';
        if (!isFinite(num)) return 'Infinity';
        if (num < 0) return '-' + formatNumber(-num);
        if (num < 1000) return Math.floor(num).toLocaleString();

        if (num >= 1e39) return num.toExponential(2).replace('+', '');
        const units = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc', 'Ud'];
        const unitIndex = Math.min(Math.floor(Math.log10(num) / 3), units.length - 1);
        const scaled = num / Math.pow(10, unitIndex * 3);
        return (scaled < 100 ? scaled.toFixed(2) : scaled.toFixed(1)) + units[unitIndex];
    }

    const SPRITE = { wp: [8, 4], ui: [8, 6] };
    const spriteAt = (kind, i) => `${i % 8 / (SPRITE[kind][0] - 1) * 100}% ${Math.floor(i / 8) / (SPRITE[kind][1] - 1) * 100}%`;
    const sprite = (kind, i, cls = '') => `<i class="pxi ${kind} ${cls}" style="background-position:${spriteAt(kind, i)}"></i>`;
    const UI = { upgrade: 0, dungeon: 19, rune: 30, gem: 39, gold: 44, ore: 45, order: 46, lock: 47 };
    const $ = id => document.getElementById(id);
    function setText(id, text) { const el = $(id); if (el && el.textContent !== String(text)) el.textContent = text; }
    const weaponDef = id => window.WEAPONS_DATABASE.find(w => w.id === id);
    const weaponIndex = id => Math.max(0, window.WEAPONS_DATABASE.findIndex(w => w.id === id));
    const TIER_KO = { Common: '일반', Uncommon: '고급', Rare: '희귀', Epic: '영웅', Legendary: '전설', Mythic: '신화', Godly: '신급', Transcendent: '초월' };

    function showToast(message, type = 'info') {
        const container = $('toast-container');
        if (!container) return;
        while (container.childElementCount >= 3) container.firstElementChild.remove();
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.textContent = message;
        container.appendChild(toast);
        setTimeout(() => toast.remove(), 3200);
    }

    let floaters = 0;
    function floatText(text, color, big) {
        if (floaters > 10) return;
        const el = document.createElement('div'), at = window.ForgeScene.anvilAt();
        el.className = `floating-hit${big ? ' big' : ''}`;
        el.textContent = text;
        el.style.cssText = `left:${at.x + (Math.random() - 0.5) * 70}px;top:${at.y - 30 - Math.random() * 20}px;color:${color}`;
        document.body.appendChild(el);
        floaters++;
        setTimeout(() => { el.remove(); floaters--; }, 700);
    }

    function showCraftToast(message, type = 'success') {
        if (!state.settings.showCraftToast) return;
        showToast(message, type);
    }

    function showSalvageToast(message, type = 'info') {
        if (!state.settings.showCraftToast) return;
        showToast(message, type);
    }

    // ------------------------------------------------------------------------
    // 3. CORE CALCULATIONS & MULTIPLIERS
    // ------------------------------------------------------------------------

    function getAdventureBuffMultiplier() {
        if (!state.adventure || !state.adventure.earnedBuffs) return 1.0;
        let mult = 1.0;
        // 5스테이지: +15%
        if (state.adventure.earnedBuffs.includes(5)) mult += 0.15;
        // 10스테이지: +30%
        if (state.adventure.earnedBuffs.includes(10)) mult += 0.30;
        // 15스테이지: +50%
        if (state.adventure.earnedBuffs.includes(15)) mult += 0.50;
        // 20스테이지: +60%
        if (state.adventure.earnedBuffs.includes(20)) mult += 0.60;
        // 25스테이지: +80%
        if (state.adventure.earnedBuffs.includes(25)) mult += 0.80;
        // 30스테이지: +200% (최종 권능)
        if (state.adventure.earnedBuffs.includes(30)) mult += 2.00;
        // 31층부터는 한 층마다 +10%
        mult += Math.max(0, (state.adventure.maxClearedStage || 0) - 30) * 0.10;
        return mult;
    }

    const STAR_STEPS = [10, 100, 1000];
    const starsOf = record => record ? STAR_STEPS.filter(n => record.timesForged >= n).length : 0;
    const getCodexStars = () => Object.values(state.codex).reduce((n, record) => n + starsOf(record), 0);
    // 룬의 특수 효과는 대표 무기에 새겨져 있을 때만 발동한다
    const hasRune = id => { const weapon = getEquippedWeapon(); return !!weapon && weapon.runeId === id; };
    const hasBuff = stage => !!(state.adventure && state.adventure.earnedBuffs && state.adventure.earnedBuffs.includes(stage));

    function getCodexBonusMultiplier() {
        // 도감에 등록된 고유 무기 1종당 +2% 영구 생산 보너스
        const totalDiscovered = Object.keys(state.codex).length;
        // 같은 무기를 10, 100, 1,000번 만들 때마다 별이 붙고 별 하나당 +2%
        let bonus = (totalDiscovered + getCodexStars()) * 0.02;

        // 세트 완성 보너스
        const allWeapons = window.WEAPONS_DATABASE || [];
        const isGodlyComplete = allWeapons.filter(w => w.tier === 'Godly').every(w => state.codex[w.id]);
        if (isGodlyComplete) bonus += 0.50; // 신급 세트 완성 보너스: +50%

        const isTranscendentComplete = allWeapons.filter(w => w.tier === 'Transcendent').every(w => state.codex[w.id]);
        if (isTranscendentComplete) bonus += 1.50; // 초월 세트 완성 보너스: +150%

        return 1 + bonus;
    }

    function getHammerProgressPerHit() {
        const base = 8;
        const upgLvl = state.upgrades.hammerPower || 0;
        const upgDef = window.UPGRADES_DATABASE.find(u => u.id === 'hammerPower');
        let bonus = upgDef ? upgDef.effect(upgLvl) : 0;
        // 5스테이지 클리어 버프: 제련 진행도 +2%
        if (state.adventure && state.adventure.earnedBuffs && state.adventure.earnedBuffs.includes(5)) {
            bonus += 2;
        }
        let total = base + bonus;
        // 25스테이지 클리어 버프: 신조의 대장장이 비전 (진행도 2배)
        if (state.adventure && state.adventure.earnedBuffs && state.adventure.earnedBuffs.includes(25)) {
            total *= 2;
        }
        if (hasBuff(10)) total *= 1.3;
        if (hasRune('r_void')) total *= 1.5;
        return Math.floor(total);
    }

    function getAnvilQualityBonus() {
        const upgLvl = state.upgrades.anvilQuality || 0;
        const upgDef = window.UPGRADES_DATABASE.find(u => u.id === 'anvilQuality');
        let bonus = upgDef ? upgDef.effect(upgLvl) : 0;
        // 15스테이지 클리어 버프: 분해 가치 2배
        if (state.adventure && state.adventure.earnedBuffs && state.adventure.earnedBuffs.includes(15)) {
            bonus += 1.0;
        }
        return 1 + bonus;
    }

    function getAutoBellowsInterval() {
        const upgLvl = state.upgrades.bellowsSpeed || 0;
        const upgDef = window.UPGRADES_DATABASE.find(u => u.id === 'bellowsSpeed');
        return upgDef ? upgDef.effect(upgLvl) : 0.85;
    }

    function getOreDropChance() {
        const upgLvl = state.upgrades.oreMagnet || 0;
        const upgDef = window.UPGRADES_DATABASE.find(u => u.id === 'oreMagnet');
        let bonus = upgDef ? upgDef.effect(upgLvl) : 0;
        // 15스테이지 클리어 버프: 에테르 수급 2배 (+20% 기본 드랍)
        if (state.adventure && state.adventure.earnedBuffs && state.adventure.earnedBuffs.includes(15)) {
            bonus += 0.20;
        }
        // 대표 장착 무기의 에메랄드 보석 보너스 (+15% per emerald)
        const eqWeapon = getEquippedWeapon();
        if (eqWeapon && Array.isArray(eqWeapon.gems)) {
            const emeraldCount = eqWeapon.gems.filter(g => g === 'gem_emerald').length;
            bonus += emeraldCount * 0.15;
        }
        return bonus;
    }

    function getCriticalChance() {
        if (state.adventure && state.adventure.earnedBuffs && state.adventure.earnedBuffs.includes(30)) {
            return 1.0; // 30스테이지 인피니트 오버로드 왕관: 크리티컬 100%
        }
        const upgLvl = state.upgrades.criticalStrike || 0;
        const upgDef = window.UPGRADES_DATABASE.find(u => u.id === 'criticalStrike');
        let crit = 0.10 + (upgDef ? upgDef.effect(upgLvl) : 0);
        // 대표 장착 무기의 다이아몬드 보석 보너스 (+12% per diamond)
        const eqWeapon = getEquippedWeapon();
        if (eqWeapon && Array.isArray(eqWeapon.gems)) {
            const diamondCount = eqWeapon.gems.filter(g => g === 'gem_diamond').length;
            crit += diamondCount * 0.12;
        }
        return crit;
    }

    function getAncientWhisperMult() {
        const upgLvl = state.upgrades.ancientWhisper || 0;
        const upgDef = window.UPGRADES_DATABASE.find(u => u.id === 'ancientWhisper');
        return upgDef ? upgDef.effect(upgLvl) : 1.0;
    }

    function getCelestialDestinyMult() {
        const upgLvl = state.upgrades.celestialDestiny || 0;
        const upgDef = window.UPGRADES_DATABASE.find(u => u.id === 'celestialDestiny');
        return upgDef ? upgDef.effect(upgLvl) : 1.0;
    }

    function getHyperCatalystMult() {
        const upgLvl = state.upgrades.hyperCatalyst || 0;
        const upgDef = window.UPGRADES_DATABASE.find(u => u.id === 'hyperCatalyst');
        return upgDef ? upgDef.effect(upgLvl) : 1.0;
    }

    function getInfiniteSingularityMult() {
        const upgLvl = state.upgrades.infiniteSingularity || 0;
        const upgDef = window.UPGRADES_DATABASE.find(u => u.id === 'infiniteSingularity');
        return upgDef ? upgDef.effect(upgLvl) : 1.0;
    }

    function computeWeaponItemPower(weaponDef, enhancement = 0, quality = 100, runeDef = null, gems = []) {
        if (!weaponDef) return 10;
        const advBuffMult = getAdventureBuffMultiplier();
        const codexMult = getCodexBonusMultiplier();
        const hyperMult = getHyperCatalystMult();
        const infMult = getInfiniteSingularityMult();
        const runeBoost = runeDef ? runeDef.boost : 1.0;
        const enhanceMult = 1 + (enhancement * 0.35); // 강화 1당 +35% 공격력 증가
        const qualityMult = quality / 100;

        // 보석 보너스 (루비당 +25% 공격력)
        let gemPowerMult = 1.0;
        if (Array.isArray(gems)) {
            const rubyCount = gems.filter(g => g === 'gem_ruby').length;
            gemPowerMult += rubyCount * 0.25;
        }

        return Math.floor(weaponDef.basePower * enhanceMult * qualityMult * runeBoost * advBuffMult * codexMult * hyperMult * infMult * gemPowerMult);
    }

    function computeWeaponSalvagePrice(weaponDef, enhancement = 0, quality = 100, runeDef = null) {
        const pwr = computeWeaponItemPower(weaponDef, enhancement, quality, runeDef);
        const anvilMult = getAnvilQualityBonus();
        const infMult = getInfiniteSingularityMult();
        let special = 1;
        if (hasRune('r_stone')) special *= 1.2;
        if (hasRune('r_genesis')) special *= 3;
        if (hasBuff(30)) special *= 3;
        return Math.floor(2 * Math.pow(pwr, 0.85) * anvilMult * infMult * special);
    }

    function getEquippedWeapon() {
        if (!state.equippedWeaponUid) return null;
        return state.inventory.find(item => item.uid === state.equippedWeaponUid) || null;
    }

    function getMercenaryTotalDPS() {
        const equipped = getEquippedWeapon();
        let baseEquipDPS = 0;
        if (equipped) {
            baseEquipDPS = equipped.power;
        }

        // 인벤토리 내의 다른 무기들도 5%씩 보조 전투력으로 기여 (수집 인센티브)
        let totalInvAux = 0;
        state.inventory.forEach(item => {
            if (item.uid !== state.equippedWeaponUid) {
                totalInvAux += Math.floor(item.power * 0.05);
            }
        });

        return (baseEquipDPS + totalInvAux) * (hasRune('r_singularity') ? 5 : 1);
    }

    // 시설, 도감, 관문 보상이 바뀌면 가진 무기의 공격력도 다시 계산한다
    function refreshWeaponPowers() {
        state.inventory.forEach(item => { item.power = computeWeaponItemPower(weaponDef(item.id), item.enhancement, item.quality, getRuneDef(item.runeId), item.gems); });
    }

    const oreMultiplier = () => window.UPGRADES_DATABASE.find(u => u.id === 'celestialBounty').effect(state.upgrades.celestialBounty || 0) * (hasBuff(30) ? 3 : 1);

    // 원정대: 단계마다 수입이 늘고, 10단계마다 두 배가 된다
    const dungeonYield = level => level * Math.pow(2, Math.floor(level / 10));
    const dungeonCost = (def, level) => level === 0 ? def.cost : def.cost * 2.5 * Math.pow(1.45, level - 1);
    const upgradeCost = (def, level) => {
        if (def.post50CostMul && level >= 50) {
            return Math.floor(def.baseCost * Math.pow(def.costMul, 49) * Math.pow(def.post50CostMul, level - 49));
        }
        return Math.floor(def.baseCost * Math.pow(def.costMul, level));
    };
    function getPassiveIncome() {
        let gold = 0;
        let ore = 0;
        window.DUNGEONS_DATABASE.forEach(d => {
            const level = state.dungeons[d.id] || 0;
            gold += d.goldPerSec * dungeonYield(level);
            ore += d.orePerSec * Math.sqrt(dungeonYield(level));
        });
        gold *= getInfiniteSingularityMult() * (hasBuff(30) ? 3 : 1);
        ore = ore * oreMultiplier() + (hasRune('r_ether') ? 1 : 0);
        return { gold, ore };
    }

    // ------------------------------------------------------------------------
    // 4. FORGING LOGIC & ANVIL STRIKING
    // ------------------------------------------------------------------------

    function strikeAnvil(e = null) {
        window.SoundFX.init();

        // 크리티컬 판정
        const critChance = getCriticalChance();
        const isCritical = Math.random() < critChance;
        window.SoundFX.playAnvilHit(isCritical);

        state.hammerClicks++;

        // 진행도 가산
        let progressGain = getHammerProgressPerHit();
        if (isCritical) {
            const berserkDef = window.UPGRADES_DATABASE.find(u => u.id === 'berserkOverdrive');
            const critMul = berserkDef ? berserkDef.effect(state.upgrades.berserkOverdrive || 0) : 3.0;
            progressGain = Math.floor(progressGain * critMul);
        }

        // 신의 망치질 (더블 타격 업그레이드)
        const dblUpgDef = window.UPGRADES_DATABASE.find(u => u.id === 'doubleStrike');
        const dblChance = dblUpgDef ? dblUpgDef.effect(state.upgrades.doubleStrike || 0) : 0;
        const isDoubleStrike = Math.random() < dblChance;
        if (isDoubleStrike) {
            progressGain *= 2;
        }

        state.forgeProgress = state.forgeProgress + progressGain;

        window.ForgeScene.strike(isCritical, isDoubleStrike || hasRune('r_thunder'));
        if (isDoubleStrike) floatText(`두 번 타격 +${progressGain}%`, '#6fdcf0', true);
        else if (isCritical) floatText(`강타 +${progressGain}%`, '#ffdf6a', true);
        else floatText(`+${progressGain}%`, '#ffb45a');

        // 에테르 광석 드랍 체크
        if (Math.random() < getOreDropChance()) {
            const amount = oreMultiplier();
            const oreGain = Math.floor(amount) + (Math.random() < amount % 1 ? 1 : 0);
            state.ore += oreGain;
            floatText(`광석 +${oreGain}`, '#6fdcf0');
        }

        // 100% 이상 도달 시 제련 완성 판정 (100% 초과분은 나머지로 보존, 연속 뽑기 지원)
        if (state.forgeProgress >= 100) {
            const rollCount = Math.floor(state.forgeProgress / 100);
            const remainder = state.forgeProgress % 100;
            state.forgeProgress = remainder; // 나머지 먼저 저장

            for (let i = 0; i < rollCount; i++) onWeaponCraftComplete(i === rollCount - 1);
            if (isPanelOpen('tab-inventory')) renderInventoryList();
            autoSave();
        }

    }

    function onWeaponCraftComplete(isLastRoll = true) {
        state.totalWeaponsForged++;
        if (isLastRoll) {
            window.SoundFX.playCraftComplete();
        }

        // 1. 무기 추첨 (RNG Roll with Ancient Whisper & Celestial Destiny Bonus)
        const whisper = getAncientWhisperMult();
        const destiny = getCelestialDestinyMult();
        const database = window.WEAPONS_DATABASE;

        // 가중치 계산 (더 좋은 등급일수록 업그레이드 보너스를 차등 곱연산 적용)
        let weightedPool = database.map(w => {
            let wWeight = w.weight;
            if (w.tier !== 'Common') {
                // 천상의 운명 공명: Uncommon 이상 모든 상위 등급의 등장 확률 증폭
                wWeight *= destiny;
            }
            if (w.tier !== 'Common' && w.tier !== 'Uncommon') {
                // 고대 비전서: Rare 이상 고티어 추가 증폭
                wWeight *= whisper;
            }
            return { item: w, weight: wWeight };
        });

        const totalWeight = weightedPool.reduce((sum, item) => sum + item.weight, 0);
        let rollVal = Math.random() * totalWeight;
        let selectedWeapon = database[0];

        for (const entry of weightedPool) {
            if (rollVal < entry.weight) {
                selectedWeapon = entry.item;
                break;
            }
            rollVal -= entry.weight;
        }

        state.currentWeaponId = selectedWeapon.id;

        // 2. 품질(Quality) 판정 (80% ~ 120% + Quality Mastery Upgrade)
        const qualBonus = (state.upgrades.qualityMastery || 0) * 2.5;
        const rawQuality = Math.floor(Math.random() * 41 + 80 + qualBonus);
        state.currentQuality = rawQuality;

        // 3. 추가 강화치(+Enhance) 판정 (축복받은 불꽃 제련 업그레이드 반영)
        const enhBonus = (state.upgrades.enhancementLuck || 0) * 0.025;
        let bonusEnhance = 0;
        const enhRoll = Math.random() + enhBonus;
        if (enhRoll > 0.98) bonusEnhance = Math.floor(Math.random() * 3) + 5; // +5 ~ +7
        else if (enhRoll > 0.85) bonusEnhance = Math.floor(Math.random() * 3) + 2; // +2 ~ +4
        else if (enhRoll > 0.50) bonusEnhance = 1; // +1
        state.currentEnhancement = bonusEnhance;

        // 4. 도감(Codex) 자동 등록 및 업데이트
        const isFirst = registerToCodex(selectedWeapon.id, bonusEnhance);

        // 5. 최고 전투력 갱신
        const currentPwr = computeWeaponItemPower(
            selectedWeapon,
            state.currentEnhancement,
            state.currentQuality,
            getRuneDef(state.activeRuneId)
        );
        if (currentPwr > state.bestWeaponPower) {
            state.bestWeaponPower = currentPwr;
        }

        orderEvent('forge', 1);
        orderEvent('tier', TIER_ORDER[selectedWeapon.tier]);
        orderEvent('quality', state.currentQuality);
        lastForged = { id: selectedWeapon.id, enhancement: bonusEnhance, quality: state.currentQuality, power: currentPwr, runeId: state.activeRuneId };
        window.ForgeScene.forged(weaponIndex(selectedWeapon.id), selectedWeapon);

        // 6. 완성 연출: 전설 이상을 처음 만들었거나 신급 이상일 때
        if (state.settings.showCutscene && TIER_ORDER[selectedWeapon.tier] >= (isFirst ? 5 : 7)) triggerCinematicCutscene(selectedWeapon, bonusEnhance);

        storeForgedWeapon(selectedWeapon, currentPwr);
        state.activeRuneId = null;
    }

    // 완성한 무기를 보관한다. 자동 분류 기준에 못 미치면 분해하고, 가방이 가득 차면 가장 약한 무기와 비교한다
    let lastForged = null;
    function storeForgedWeapon(def, power) {
        const item = {
            uid: generateUID(), id: def.id, enhancement: state.currentEnhancement, quality: state.currentQuality,
            runeId: state.activeRuneId, power, locked: false, gems: [], forgedAt: Date.now()
        };
        const sell = target => {
            const gold = computeWeaponSalvagePrice(weaponDef(target.id), target.enhancement, target.quality, getRuneDef(target.runeId));
            earnGold(gold);
            state.totalSalvages++;
            orderEvent('salvage', 1);
            (target.gems || []).forEach(id => { state.gems[id] = (state.gems[id] || 0) + 1; });
            return gold;
        };
        const filter = state.autoFilter;
        if (filter.enabled && !(TIER_ORDER[def.tier] >= TIER_ORDER[filter.minTier] && item.quality >= filter.minQuality && item.enhancement >= filter.minEnhance && power >= filter.minPower)) {
            showCraftToast(`${def.name} 분해, 골드 +${formatNumber(sell(item))}`, 'info');
            return;
        }
        if (state.inventory.length >= state.maxInventorySlots) {
            const weakest = state.inventory.filter(i => !i.locked && i.uid !== state.equippedWeaponUid).sort((a, b) => a.power - b.power)[0];
            if (!weakest || weakest.power >= power) {
                showCraftToast(`가방이 가득 차 ${def.name} 분해, 골드 +${formatNumber(sell(item))}`, 'warning');
                return;
            }
            sell(weakest);
            state.inventory.splice(state.inventory.indexOf(weakest), 1);
        }
        state.inventory.push(item);
        if (!state.equippedWeaponUid) state.equippedWeaponUid = item.uid;
        showCraftToast(`${TIER_KO[def.tier]} 무기 완성: ${def.name}${item.enhancement ? ` +${item.enhancement}` : ''}`, 'success');
    }

    function earnGold(amount) {
        state.gold += amount;
        orderEvent('gold', amount);
    }

    // ---- 손님 의뢰: 항상 세 개. 끝낼수록 목표와 보상이 커진다
    const ORDER_KINDS = {
        forge: { text: n => `무기 ${n.toLocaleString()}개 만들기`, goal: lv => Math.round(10 * Math.pow(1.45, lv)), icon: 1 },
        tier: { text: n => `${TIER_KO[Object.keys(TIER_ORDER)[n - 1]]} 등급 이상 만들기`, goal: lv => [3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8][Math.min(10, lv)], max: true, icon: 17 },
        salvage: { text: n => `무기 ${n.toLocaleString()}개 분해하기`, goal: lv => Math.round(8 * Math.pow(1.45, lv)), icon: 9 },
        gold: { text: n => `골드 ${formatNumber(n)} 벌기`, goal: lv => Math.round(600 * Math.pow(6, lv)), icon: 44 },
        enhance: { text: n => `대장장이 강화로 +${n} 만들기`, goal: lv => Math.min(30, 4 + lv * 2), max: true, icon: 0 },
        stage: { text: n => `모험 ${n}층 돌파하기`, goal: lv => Math.max(1, (state.adventure.maxClearedStage || 0) + 1 + (lv > 4 ? 1 : 0)), max: true, icon: 10 },
        quality: { text: n => `품질 ${n}% 이상 무기 만들기`, goal: lv => Math.min(300, 112 + lv * 8), max: true, icon: 4 }
    };
    function fillOrders() {
        while (state.orders.length < 3) {
            const n = state.orderLevel++, lv = Math.floor(n / 4), used = state.orders.map(o => o.kind);
            const kinds = Object.keys(ORDER_KINDS).filter(k => !used.includes(k) && !(k === 'enhance' && lv > 13));
            const kind = kinds[n * 3 % kinds.length];
            state.orders.push({ kind, goal: ORDER_KINDS[kind].goal(lv), now: 0, gold: Math.round(150 * Math.pow(4.2, lv)), ore: Math.round(25 * Math.pow(1.5, lv)), gem: n % 3 === 2 ? window.GEMS_DATABASE[n % 5].id : null });
        }
    }
    function orderEvent(kind, amount) {
        for (const o of state.orders) {
            if (o.kind !== kind || o.now >= o.goal) continue;
            o.now = Math.min(o.goal, ORDER_KINDS[kind].max ? Math.max(o.now, amount) : o.now + amount);
            if (o.now >= o.goal) showToast(`의뢰 완료: ${ORDER_KINDS[kind].text(o.goal)}`, 'success');
        }
    }
    function claimOrder(index) {
        const o = state.orders[index];
        if (!o || o.now < o.goal) return;
        state.gold += o.gold;
        state.ore += o.ore;
        if (o.gem) state.gems[o.gem] = (state.gems[o.gem] || 0) + 1;
        state.orders.splice(index, 1);
        fillOrders();
        window.SoundFX.playCraftComplete();
        window.ForgeScene.celebrate();
        renderOrders();
        updateUI();
        autoSave();
    }
    function renderOrders() {
        $('orders-list').innerHTML = state.orders.map((o, i) => {
            const kind = ORDER_KINDS[o.kind], gem = window.GEMS_DATABASE.find(g => g.id === o.gem);
            return `<div class="card-row ${o.now >= o.goal ? 'done' : ''}">${sprite('ui', kind.icon)}<div class="grow"><b>${kind.text(o.goal)}</b><small>골드 ${formatNumber(o.gold)}, 광석 ${formatNumber(o.ore)}${gem ? `, ${gem.name}` : ''}</small><span class="meter"><b style="width:${o.now / o.goal * 100}%"></b></span></div><button class="buy" data-order="${i}" ${o.now >= o.goal ? '' : 'disabled'}>받기</button></div>`;
        }).join('');
    }

    // 티어 순위 맵 (Common < Uncommon < Rare < Epic < Legendary < Mythic < Godly < Transcendent)
    const TIER_ORDER = {
        'Common': 1,
        'Uncommon': 2,
        'Rare': 3,
        'Epic': 4,
        'Legendary': 5,
        'Mythic': 6,
        'Godly': 7,
        'Transcendent': 8
    };


    // 스마트 자동 분류 컨트롤 UI 동기화 및 이벤트 등록
    function initAutoFilterControls() {
        const f = state.autoFilter, hint = () => setText('auto-filter-status-hint', f.enabled ? `${TIER_KO[f.minTier]} 이상, 품질 ${f.minQuality}%, +${f.minEnhance}, 공격력 ${formatNumber(f.minPower)}` : '꺼짐');
        $('filter-min-tier').innerHTML = Object.keys(TIER_ORDER).map(t => `<option value="${t}">${TIER_KO[t]} 이상</option>`).join('');
        $('auto-filter-enable-toggle').checked = !!f.enabled;
        $('auto-filter-enable-toggle').onchange = e => { f.enabled = e.target.checked; hint(); autoSave(); };
        for (const [id, key] of [['filter-min-tier', 'minTier'], ['filter-min-quality', 'minQuality'], ['filter-min-enhance', 'minEnhance'], ['filter-min-power', 'minPower']]) {
            $(id).value = f[key];
            $(id).onchange = e => { f[key] = key === 'minTier' ? e.target.value : parseInt(e.target.value, 10) || 0; hint(); autoSave(); };
        }
        hint();
    }

    function getRuneDef(runeId) {
        if (!runeId) return null;
        return window.RUNES_DATABASE.find(r => r.id === runeId) || null;
    }

    function registerToCodex(weaponId, enhancement) {
        const isFirst = !state.codex[weaponId];
        const record = isFirst ? (state.codex[weaponId] = { discovered: true, timesForged: 1, maxEnhance: enhancement, firstDiscoveredAt: Date.now() }) : state.codex[weaponId];
        if (!isFirst) {
            record.timesForged += 1;
            record.maxEnhance = Math.max(record.maxEnhance, enhancement);
        }
        const gotStar = STAR_STEPS.includes(record.timesForged);
        if (isFirst || gotStar) {
            refreshWeaponPowers();
            showToast(isFirst ? `도감 등록: ${weaponDef(weaponId).name}` : `${weaponDef(weaponId).name} 별 ${starsOf(record)}개, 공격력 +2%`, 'success');
        }
        return isFirst;
    }

    // ------------------------------------------------------------------------
    // 5. INVENTORY & WEAPON MANAGEMENT (FIXES MONEY MULTIPLY BUG)
    // ------------------------------------------------------------------------




    function equipWeapon(uid) {
        const item = state.inventory.find(i => i.uid === uid);
        if (!item) return;

        state.equippedWeaponUid = uid;
        const wDef = window.WEAPONS_DATABASE.find(w => w.id === item.id);
        showToast(`[${wDef.name} +${item.enhancement}] 대표 무기로 장착했습니다!`, 'success');
        window.SoundFX.playBuySound();
        updateUI();
        autoSave();
    }

    function salvageInventoryItem(uid) {
        const index = state.inventory.findIndex(i => i.uid === uid);
        if (index === -1) return;

        const item = state.inventory[index];
        if (item.locked) {
            showToast('잠겨있는 무기는 분해할 수 없습니다. 잠금을 해제하세요.', 'warning');
            return;
        }

        const wDef = window.WEAPONS_DATABASE.find(w => w.id === item.id);
        const rDef = getRuneDef(item.runeId);
        const price = computeWeaponSalvagePrice(wDef, item.enhancement, item.quality, rDef);

        earnGold(price);
        state.totalSalvages++;
        orderEvent('salvage', 1);
        (item.gems || []).forEach(id => { state.gems[id] = (state.gems[id] || 0) + 1; });
        window.SoundFX.playCoinSound();

        // 장착된 무기 해제 처리
        if (state.equippedWeaponUid === uid) {
            state.equippedWeaponUid = null;
        }

        state.inventory.splice(index, 1);
        showSalvageToast(`[${wDef.name}] 판매 완료! (+${formatNumber(price)} 골드)`, 'info');

        // 판매 즉시 인벤토리 뷰 갱신하여 화면에서 사라지게 처리
        renderInventoryList();
        updateUI();
        autoSave();
    }

    function toggleLockInventoryItem(uid) {
        const item = state.inventory.find(i => i.uid === uid);
        if (!item) return;
        item.locked = !item.locked;
        renderInventoryList();
        updateUI();
        autoSave();
    }

    // 잠금된 장비 이외의 모든 무기 일괄 판매 (신규 기능)
    function salvageAllUnlockedItems() {
        const unlockedItems = state.inventory.filter(i => !i.locked && i.uid !== state.equippedWeaponUid);

        if (unlockedItems.length === 0) {
            showToast('판매할 수 있는 잠금 해제 무기가 없습니다. (대표 무기 및 잠금 무기 제외)', 'info');
            return;
        }

        let totalGold = 0;
        unlockedItems.forEach(item => {
            const wDef = window.WEAPONS_DATABASE.find(w => w.id === item.id);
            const rDef = getRuneDef(item.runeId);
            totalGold += computeWeaponSalvagePrice(wDef, item.enhancement, item.quality, rDef);
            (item.gems || []).forEach(id => { state.gems[id] = (state.gems[id] || 0) + 1; });
        });

        // 잠금된 무기 및 대표 무기만 보존
        state.inventory = state.inventory.filter(i => i.locked || i.uid === state.equippedWeaponUid);
        earnGold(totalGold);
        state.totalSalvages += unlockedItems.length;
        orderEvent('salvage', unlockedItems.length);
        window.SoundFX.playCoinSound();

        showSalvageToast(`잠금 외 무기 ${unlockedItems.length}개 일괄 판매 완료! (+${formatNumber(totalGold)} 골드)`, 'success');
        renderInventoryList();
        updateUI();
        autoSave();
    }

    // ------------------------------------------------------------------------
    // 6. RUNE INSCRIPTION SYSTEM (인벤토리 장비 선택 각인 지원)
    // ------------------------------------------------------------------------

    function rollRune() {
        const cost = 50;
        if (state.ore < cost) {
            showToast(`에테르 광석이 부족합니다! (${cost}개 필요)`, 'warning');
            return;
        }

        const selector = document.getElementById('rune-target-select');
        const targetVal = selector ? selector.value : 'current';

        state.ore -= cost;
        window.SoundFX.init();

        const runes = window.RUNES_DATABASE;
        const totalWeight = runes.reduce((sum, r) => sum + r.weight, 0);
        let rollVal = Math.random() * totalWeight;
        let selectedRune = runes[0];

        for (const r of runes) {
            if (rollVal < r.weight) {
                selectedRune = r;
                break;
            }
            rollVal -= r.weight;
        }

        let targetWeaponName = '';

        if (targetVal === 'current') {
            state.activeRuneId = selectedRune.id;
            targetWeaponName = '다음에 만들 무기';
        } else {
            // 인벤토리 무기에 직접 각인
            const invItem = state.inventory.find(i => i.uid === targetVal);
            if (invItem) {
                invItem.runeId = selectedRune.id;
                const wDef = window.WEAPONS_DATABASE.find(w => w.id === invItem.id);
                // 각인된 룬 반영하여 공격력 재계산
                invItem.power = computeWeaponItemPower(wDef, invItem.enhancement, invItem.quality, selectedRune, invItem.gems);
                targetWeaponName = `${wDef ? wDef.name : ''} +${invItem.enhancement}`;
            } else {
                state.activeRuneId = selectedRune.id;
                targetWeaponName = '다음에 만들 무기';
            }
        }

        window.SoundFX.playBuySound();

        const altar = $('active-rune-icon').getBoundingClientRect();
        window.ForgeScene.burst(altar.left + 32, altar.top + 32, 24, selectedRune.color);

        if (selectedRune.cutscene) window.ForgeScene.celebrate(selectedRune.color);

        showCraftToast(`[${targetWeaponName}]에 고대 룬 [${selectedRune.name}] 각인 완료!`, 'success');
        renderInventoryList();
        renderRuneTargetSelector();
        updateUI();
        autoSave();

        return selectedRune;
    }

    // 룬 자동 인챈트 루프 제어 (지정 룬이 뜰 때까지 자동 시도)
    let autoRuneTimer = null;
    let isAutoRuneActive = false;

    // 룬 티어 랭크 비교용
    const RUNE_TIER_RANK = {
        'r_spark': 1,
        'r_stone': 2,
        'r_ether': 3,
        'r_thunder': 4,
        'r_void': 5,
        'r_genesis': 6,
        'r_singularity': 7,
        'r_transcendence': 8,
        'r_omnipotence': 9
    };

    function startAutoRune() {
        const toggleBtn = document.getElementById('auto-rune-toggle-btn');
        const targetSel = document.getElementById('auto-rune-target-tier');
        if (!targetSel) return;

        const targetRuneId = targetSel.value;
        const targetRank = RUNE_TIER_RANK[targetRuneId] || 1;

        if (state.ore < 50) {
            showToast('에테르 광석이 부족하여 자동 각인을 시작할 수 없습니다. (최소 50개 필요)', 'warning');
            return;
        }

        isAutoRuneActive = true;
        if (toggleBtn) {
            toggleBtn.innerText = '멈추기';
            toggleBtn.className = 'danger';
        }

        showToast(`자동 룬 각인 시작! [목표 룬 도달 시 자동 정지]`, 'info');

        function step() {
            if (!isAutoRuneActive) return;

            if (state.ore < 50) {
                stopAutoRune();
                showToast('에테르 광석이 모두 소진되어 자동 각인이 중단되었습니다.', 'warning');
                return;
            }

            const rolled = rollRune();
            const rolledRank = rolled ? (RUNE_TIER_RANK[rolled.id] || 0) : 0;

            if (rolledRank >= targetRank) {
                stopAutoRune();
                showToast(`목표 달성! [${rolled.name}] 각인 성공으로 자동 인챈트를 종료합니다.`, 'success');
                return;
            }

            autoRuneTimer = setTimeout(step, 40); // 0.04초(25회/초) 초고속 주기 연속 각인
        }

        step();
    }

    function stopAutoRune() {
        isAutoRuneActive = false;
        if (autoRuneTimer) {
            clearTimeout(autoRuneTimer);
            autoRuneTimer = null;
        }
        const toggleBtn = document.getElementById('auto-rune-toggle-btn');
        if (toggleBtn) {
            toggleBtn.innerText = '나올 때까지 반복';
            toggleBtn.className = '';
        }
    }

    // 인벤토리 무기 및 현재 작업대 무기를 룬 제단 셀렉터에 동기화
    function renderRuneTargetSelector() {
        const selector = $('rune-target-select'), current = selector.value || state.equippedWeaponUid;
        selector.innerHTML = weaponOptions() + '<option value="current">다음에 만들 무기</option>';
        if ([...selector.options].some(o => o.value === current)) selector.value = current;
    }
    // 무기 고르기 목록: 대표 무기가 맨 위, 나머지는 공격력 순
    function weaponOptions() {
        return [...state.inventory].sort((a, b) => (b.uid === state.equippedWeaponUid) - (a.uid === state.equippedWeaponUid) || b.power - a.power).map(item => {
            const rune = getRuneDef(item.runeId);
            return `<option value="${item.uid}">${item.uid === state.equippedWeaponUid ? '[대표] ' : ''}${weaponDef(item.id).name} +${item.enhancement}${rune ? `, ${rune.name}` : ''}, 공격력 ${formatNumber(item.power)}</option>`;
        }).join('');
    }

    // ------------------------------------------------------------------------
    // 6-1. BLACKSMITH ENHANCEMENT SYSTEM (대장장이 +30강 한계돌파)
    // ------------------------------------------------------------------------

    // 강화 단계별 기본 확률표 (성공, 대성공, 유지, 하락, 파괴/초기화)
    function getEnhanceOdds(currentLvl) {
        let success = 0.70;
        let great = 0.05;
        let maintain = 0.25;
        let down = 0.00;
        let broken = 0.00;

        if (currentLvl === 0) {
            success = 0.90; great = 0.10; maintain = 0.00; down = 0.00; broken = 0.00;
        } else if (currentLvl <= 3) {
            success = 0.80; great = 0.08; maintain = 0.12; down = 0.00; broken = 0.00;
        } else if (currentLvl <= 6) {
            success = 0.65; great = 0.06; maintain = 0.25; down = 0.04; broken = 0.00;
        } else if (currentLvl <= 9) {
            success = 0.50; great = 0.05; maintain = 0.30; down = 0.12; broken = 0.03;
        } else if (currentLvl <= 12) {
            success = 0.38; great = 0.04; maintain = 0.32; down = 0.20; broken = 0.06;
        } else if (currentLvl <= 15) {
            success = 0.25; great = 0.03; maintain = 0.35; down = 0.27; broken = 0.10;
        } else if (currentLvl <= 18) {
            success = 0.15; great = 0.02; maintain = 0.35; down = 0.33; broken = 0.15;
        } else if (currentLvl <= 21) {
            success = 0.10; great = 0.015; maintain = 0.35; down = 0.35; broken = 0.185;
        } else if (currentLvl <= 25) {
            success = 0.06; great = 0.01; maintain = 0.35; down = 0.36; broken = 0.22;
        } else if (currentLvl <= 28) {
            success = 0.035; great = 0.005; maintain = 0.35; down = 0.36; broken = 0.25;
        } else { // 29강 -> 30강 초월 신화 난이도
            success = 0.015; great = 0.002; maintain = 0.35; down = 0.353; broken = 0.28;
        }

        // 업그레이드 보너스 적용
        const masterDef = window.UPGRADES_DATABASE.find(u => u.id === 'smithMastery');
        const bonusSuccess = masterDef ? masterDef.effect(state.upgrades.smithMastery || 0) : 0;
        success += bonusSuccess;

        // 신규 업그레이드: 초월적 담금질 기운 (대성공 확률 증가)
        const greatAuraDef = window.UPGRADES_DATABASE.find(u => u.id === 'greatSuccessAura');
        if (greatAuraDef) {
            great += greatAuraDef.effect(state.upgrades.greatSuccessAura || 0);
        }

        // 20스테이지 클리어 버프: 강화 성공률 +3%
        if (state.adventure && state.adventure.earnedBuffs && state.adventure.earnedBuffs.includes(20)) {
            success += 0.03;
        }
        if (hasRune('r_omnipotence')) success += 0.10;

        // 25스테이지 클리어 버프: 대성공 확률 +5%
        if (state.adventure && state.adventure.earnedBuffs && state.adventure.earnedBuffs.includes(25)) {
            great += 0.05;
        }

        const safetyDef = window.UPGRADES_DATABASE.find(u => u.id === 'safetyForge');
        const reduceBroken = safetyDef ? safetyDef.effect(state.upgrades.safetyForge || 0) : 0;
        broken = Math.max(0, broken - reduceBroken);

        // 합계 100% 정규화
        const sum = success + great + maintain + down + broken;
        return {
            success: success / sum,
            great: great / sum,
            maintain: maintain / sum,
            down: down / sum,
            broken: broken / sum
        };
    }

    function getEnhanceCost(currentLvl) {
        // 골드 & 광석 소모량 계산
        const gold = Math.floor(150 * Math.pow(1.48, currentLvl));
        const ore = Math.floor(2 + Math.pow(1.36, currentLvl));
        return { gold, ore };
    }

    function renderBlacksmithSelector() {
        const selector = $('smith-target-select'), current = selector.value || state.equippedWeaponUid;
        selector.innerHTML = weaponOptions() || '<option value="">먼저 무기를 만드세요</option>';
        if ([...selector.options].some(o => o.value === current)) selector.value = current;
        updateBlacksmithUI();
    }

    const ODDS = [['great', '대성공 +2', '#6fdcf0'], ['success', '성공 +1', '#a4d867'], ['maintain', '유지', '#9a7a6a'], ['down', '하락 -1', '#ff9a4a'], ['broken', '+0으로', '#e0403a']];
    let smithSignature = '';
    function updateBlacksmithUI() {
        const item = state.inventory.find(i => i.uid === $('smith-target-select').value), btn = $('smith-enhance-btn');
        if (!item) {
            btn.disabled = true;
            return;
        }
        const isMax = item.enhancement >= 30, cost = getEnhanceCost(item.enhancement), afford = state.gold >= cost.gold && state.ore >= cost.ore;
        const signature = JSON.stringify([item.uid, item.enhancement, item.power, item.gems, afford, state.gems, state.upgrades.smithMastery, state.upgrades.safetyForge, state.upgrades.greatSuccessAura, window.GEMS_DATABASE.map(g => state.ore >= g.costOre)]);
        if (signature === smithSignature) return;
        smithSignature = signature;
        const def = weaponDef(item.id), rune = getRuneDef(item.runeId), odds = getEnhanceOdds(item.enhancement);
        setText('smith-weapon-title', `${rune ? `${rune.name} ` : ''}${def.name}`);
        $('smith-weapon-title').style.color = def.color;
        $('smith-weapon-icon').style.backgroundPosition = spriteAt('wp', weaponIndex(item.id));
        setText('smith-current-enhance', `+${item.enhancement}`);
        setText('smith-next-enhance', isMax ? '최고' : `+${item.enhancement + 1}`);
        setText('smith-weapon-power', formatNumber(item.power));
        const shown = ODDS.filter(([key]) => odds[key] > 0);
        $('smith-odds').innerHTML = `<div>${shown.map(([key, , color]) => `<i style="width:${odds[key] * 100}%;background:${color}"></i>`).join('')}</div><ul>${shown.map(([key, name, color]) => `<li style="--c:${color}">${name} ${(odds[key] * 100).toFixed(odds[key] < 0.1 ? 1 : 0)}%</li>`).join('')}</ul>`;
        btn.disabled = isMax || !afford;
        btn.textContent = isMax ? '최고 단계입니다' : `강화하기 (골드 ${formatNumber(cost.gold)}, 광석 ${cost.ore})`;
        renderGemSocketsUI(item);
    }

    const socketsOf = item => Math.min(5, Math.floor(item.enhancement / 5));
    function renderGemSocketsUI(item) {
        if (!item.gems) item.gems = [];
        const open = socketsOf(item), gemAt = id => window.GEMS_DATABASE.findIndex(g => g.id === id);
        $('gem-socket-slots-row').innerHTML = [0, 1, 2, 3, 4].map(i => item.gems[i] ? `<button class="remove-gem-btn" data-slot="${i}" title="누르면 빼냅니다">${sprite('ui', UI.gem + gemAt(item.gems[i]))}</button>` : `<button disabled>${i < open ? '빈 칸' : `+${(i + 1) * 5}강`}</button>`).join('');
        $('gem-inventory-row').innerHTML = window.GEMS_DATABASE.map((gem, i) => `<div class="card-row">${sprite('ui', UI.gem + i)}<div class="grow"><b style="color:${gem.color}">${gem.name} <span class="lv">x${state.gems[gem.id] || 0}</span></b><small>${gem.desc}</small></div>
            <button class="craft-gem-btn" data-id="${gem.id}" ${state.ore >= gem.costOre ? '' : 'disabled'}>연마 (광석 ${gem.costOre})</button><button class="equip-gem-btn buy" style="min-width:0" data-id="${gem.id}" ${state.gems[gem.id] > 0 && item.gems.length < open ? '' : 'disabled'}>장착</button></div>`).join('');
    }

    function executeBlacksmithEnhance() {
        const selector = document.getElementById('smith-target-select');
        const uid = selector ? selector.value : null;
        const item = state.inventory.find(i => i.uid === uid);
        if (!item || item.enhancement >= 30) return;

        const cost = getEnhanceCost(item.enhancement);
        if (state.gold < cost.gold || state.ore < cost.ore) {
            showToast('재화가 부족합니다! (골드 또는 에테르 광석 확인)', 'warning');
            return;
        }

        state.gold -= cost.gold;
        state.ore -= cost.ore;

        const odds = getEnhanceOdds(item.enhancement);
        const roll = Math.random();
        const wDef = window.WEAPONS_DATABASE.find(w => w.id === item.id);
        const rDef = getRuneDef(item.runeId);
        const prevEnh = item.enhancement;

        let resultType = 'fail';

        if (roll < odds.success) {
            // 성공 (+1)
            item.enhancement += 1;
            resultType = 'success';
        } else if (roll < odds.success + odds.great) {
            // 대성공 (+2)
            item.enhancement = Math.min(30, item.enhancement + 2);
            resultType = 'great';
        } else if (roll < odds.success + odds.great + odds.maintain) {
            // 유지
            resultType = 'maintain';
        } else if (roll < odds.success + odds.great + odds.maintain + odds.down) {
            // 하락 (-1)
            item.enhancement = Math.max(0, item.enhancement - 1);
            resultType = 'down';
        } else {
            // 초기화 / 박살 (0으로 초기화)
            item.enhancement = 0;
            resultType = 'broken';
        }

        orderEvent('enhance', item.enhancement);
        // 새 스탯 및 파워 갱신
        item.power = computeWeaponItemPower(wDef, item.enhancement, item.quality, rDef, item.gems);

        // 연출 및 사운드 피드백
        if (resultType === 'great') {
            window.SoundFX.playLegendaryFanfare();
            window.ForgeScene.celebrate('#6fdcf0');
            showToast(`대성공!! 운명의 불꽃이 폭발하여 [+${item.enhancement}] 2단계 급상승!`, 'success');
        } else if (resultType === 'success') {
            window.SoundFX.playBuySound();
            window.ForgeScene.strike(true, false);
            showToast(`강화 성공! [+${prevEnh}] → [+${item.enhancement}] 도달!`, 'success');
        } else if (resultType === 'maintain') {
            window.SoundFX.playAnvilHit(false);
            showToast(`강화 실패! 단계가 안전하게 유지되었습니다. (+${item.enhancement})`, 'info');
        } else if (resultType === 'down') {
            window.SoundFX.playAnvilHit(true);
            showToast(`강화 실패로 등급이 미끄러졌습니다... (+${item.enhancement})`, 'warning');
        } else if (resultType === 'broken') {
            window.SoundFX.playAnvilHit(true);
            showToast(`대장장이의 실수로 모루가 폭발했습니다! 강화 단계가 [+0]으로 초기화되었습니다!`, 'danger');
        }

        renderBlacksmithSelector();
        renderInventoryList();
        renderRuneTargetSelector();
        updateUI();
        autoSave();
    }

    function craftGemstone(gemId) {
        const gem = window.GEMS_DATABASE.find(g => g.id === gemId);
        if (!gem) return;
        if (state.ore < gem.costOre) {
            showToast(`에테르 광석이 부족합니다! (${gem.costOre}광석 필요)`, 'warning');
            return;
        }
        state.ore -= gem.costOre;
        state.gems[gemId] = (state.gems[gemId] || 0) + 1;
        window.SoundFX.playBuySound();
        showToast(`광석 [${gem.name}] 연마 완료!`, 'success');
        updateBlacksmithUI();
        updateUI();
        autoSave();
    }

    function equipGemToTargetWeapon(gemId) {
        const selector = document.getElementById('smith-target-select');
        const uid = selector ? selector.value : null;
        const item = state.inventory.find(i => i.uid === uid);
        if (!item) return;

        const maxSockets = socketsOf(item);
        if (!item.gems) item.gems = [];
        if (item.gems.length >= maxSockets) {
            showToast('더 이상 장착할 수 있는 소켓 슬롯이 없습니다! (+강화 필요)', 'warning');
            return;
        }

        if ((state.gems[gemId] || 0) <= 0) {
            showToast('보유한 보석이 없습니다!', 'warning');
            return;
        }

        state.gems[gemId] -= 1;
        item.gems.push(gemId);

        const wDef = window.WEAPONS_DATABASE.find(w => w.id === item.id);
        const rDef = getRuneDef(item.runeId);
        item.power = computeWeaponItemPower(wDef, item.enhancement, item.quality, rDef, item.gems);

        window.SoundFX.playCraftComplete();
        const gem = window.GEMS_DATABASE.find(g => g.id === gemId);
        showToast(`[${gem ? gem.name : '보석'}] 소켓 장착 완료!`, 'success');
        updateBlacksmithUI();
        renderInventoryList();
        updateUI();
        autoSave();
    }

    function removeGemFromTargetWeapon(slotIndex) {
        const selector = document.getElementById('smith-target-select');
        const uid = selector ? selector.value : null;
        const item = state.inventory.find(i => i.uid === uid);
        if (!item || !item.gems || !item.gems[slotIndex]) return;

        const removedGemId = item.gems.splice(slotIndex, 1)[0];
        state.gems[removedGemId] = (state.gems[removedGemId] || 0) + 1;

        const wDef = window.WEAPONS_DATABASE.find(w => w.id === item.id);
        const rDef = getRuneDef(item.runeId);
        item.power = computeWeaponItemPower(wDef, item.enhancement, item.quality, rDef, item.gems);

        window.SoundFX.playCoinSound();
        showToast('광석 보석을 안전하게 추출하여 보관함에 반환했습니다.', 'info');
        updateBlacksmithUI();
        renderInventoryList();
        updateUI();
        autoSave();
    }

    function buyUpgrade(upgradeId) {
        const def = window.UPGRADES_DATABASE.find(u => u.id === upgradeId);
        if (!def) return;

        const currentLvl = state.upgrades[upgradeId] || 0;
        if (currentLvl >= def.maxLevel) {
            showToast('이미 최고 레벨에 도달했습니다!', 'warning');
            return;
        }

        const cost = upgradeCost(def, currentLvl);
        if (state.gold < cost) {
            showToast(`골드가 부족합니다! (${formatNumber(cost)} 골드 필요)`, 'warning');
            return;
        }

        state.gold -= cost;
        state.upgrades[upgradeId] = currentLvl + 1;
        refreshWeaponPowers();
        window.SoundFX.playBuySound();

        updateUI();
        autoSave();
    }

    // ------------------------------------------------------------------------
    // 8. DUNGEON EXPEDITION SYSTEM
    // ------------------------------------------------------------------------

    function unlockDungeon(dungeonId) {
        const def = window.DUNGEONS_DATABASE.find(d => d.id === dungeonId), level = state.dungeons[dungeonId] || 0, cost = dungeonCost(def, level);
        if (state.gold < cost || (level === 0 && getMercenaryTotalDPS() < def.reqPower)) return;
        state.gold -= cost;
        state.dungeons[dungeonId] = level + 1;
        window.SoundFX.playBuySound();
        if (level === 0) showToast(`${def.name} 원정 시작`, 'success');
        updateUI();
        autoSave();
    }

    // ------------------------------------------------------------------------
    // 9. ADVENTURE MODE (ACTION RPG ENGINE - REPLACES ASCENSION)
    // ------------------------------------------------------------------------

    let adventureBattleState = null;
    const stick = { x: 0, y: 0 }; // 터치 조이스틱
    const playerKeys = { w: false, a: false, s: false, d: false, space: false, shift: false, e: false };

    // 30층 다음은 심연: 앞의 서른 층이 점점 강해져 되돌아온다
    function getStage(n) {
        const list = window.STAGES_DATABASE;
        const gold = list[Math.min(n, list.length) - 1].rewardGold / (1 + Math.min(n, list.length) / 2); // 관문 보상이 시설 비용을 앞지르지 않게
        if (n <= list.length) return { ...list[n - 1], rewardGold: Math.round(gold) };
        const base = list[(n - 1) % list.length], top = list[list.length - 1], k = Math.pow(1.9, n - list.length);
        return {
            ...base, stage: n, name: `심연의 ${base.name.replace(/ \(.*\)/, '')}`, desc: '끝을 넘어선 자에게만 열리는 층입니다. 돌파할 때마다 공격력이 영구히 10% 오릅니다.', buffReward: null,
            recPower: top.recPower * k, bossHp: top.bossHp * 2.5 * k, bossAtk: top.bossAtk * 2.5 * k, minionHp: top.minionHp * 2 * k, minionAtk: top.minionAtk * 2.5 * k, minionCount: 45, rewardGold: gold * k, rewardOre: Math.round(top.rewardOre * Math.pow(1.15, n - list.length))
        };
    }

    function selectAdventureStage(stageNum) {
        const target = Math.max(1, Math.min((state.adventure.maxClearedStage || 0) + 1, stageNum));
        state.adventure.currentStage = target;
        renderAdventureStageUI();
    }

    function renderAdventureStageUI() {
        const n = state.adventure.currentStage || 1, def = getStage(n), weapon = getEquippedWeapon();
        setText('adv-stage-num', `${n}층`);
        setText('adv-stage-name', def.name);
        setText('adv-stage-desc', def.desc);
        setText('adv-rec-power', formatNumber(def.recPower));
        $('adv-rec-power').style.color = weapon && weapon.power >= def.recPower ? 'var(--ok)' : 'var(--bad)';
        $('adv-boss-art').style.backgroundPositionX = `${-((n - 1) % 30) * 128}px`;
        setText('adv-boss-name', def.bossName);
        setText('adv-boss-hp', formatNumber(def.bossHp));
        setText('adv-boss-atk', formatNumber(def.bossAtk));
        setText('adv-buff-text', def.buffReward ? `첫 돌파 보상, ${def.buffReward.title}: ${def.buffReward.desc}` : '');
        $('adv-prev-stage-btn').disabled = n <= 1;
        $('adv-next-stage-btn').disabled = n > (state.adventure.maxClearedStage || 0);
        renderEarnedBuffsList();
    }

    function renderEarnedBuffsList() {
        const abyss = Math.max(0, (state.adventure.maxClearedStage || 0) - 30);
        $('adv-earned-buffs-list').innerHTML = window.STAGES_DATABASE.filter(d => d.buffReward).map((d, i) => `<div class="card-row ${hasBuff(d.stage) ? '' : 'off'}">${sprite('ui', [10, 15, 17, 12, 1, 18][i])}<div class="grow"><b>${d.stage}층, ${d.buffReward.title}</b><small>${d.buffReward.desc}</small></div></div>`).join('')
            + (abyss ? `<div class="card-row">${sprite('ui', 28)}<div class="grow"><b>심연 ${abyss}층 돌파</b><small>공격력 +${abyss * 10}%</small></div></div>` : '');
    }

    function startAdventureBattle() {
        const stageNum = state.adventure.currentStage || 1;
        const stageDef = getStage(stageNum);

        const eqWeapon = getEquippedWeapon();
        const basePlayerPower = eqWeapon ? eqWeapon.power : 10;
        const wDef = eqWeapon ? window.WEAPONS_DATABASE.find(w => w.id === eqWeapon.id) : null;

        // 플레이어 기본 체력 및 버프 반영
        let playerMaxHp = 120 + Math.floor(basePlayerPower * 0.75);
        const vitalityDef = window.UPGRADES_DATABASE.find(u => u.id === 'heroicVitality');
        if (vitalityDef) {
            playerMaxHp = Math.floor(playerMaxHp * vitalityDef.effect(state.upgrades.heroicVitality || 0));
        }
        if (state.adventure.earnedBuffs.includes(5)) playerMaxHp = Math.floor(playerMaxHp * 1.25);
        if (state.adventure.earnedBuffs.includes(15)) playerMaxHp = Math.floor(playerMaxHp * 1.50);
        if (state.adventure.earnedBuffs.includes(30)) playerMaxHp = Math.floor(playerMaxHp * 3.00);

        let playerSpeed = 160;
        let playerSwingDuration = 0.22;
        const swiftDef = window.UPGRADES_DATABASE.find(u => u.id === 'swiftStep');
        if (swiftDef) {
            const sEff = swiftDef.effect(state.upgrades.swiftStep || 0);
            playerSpeed = Math.floor(playerSpeed * (1 + sEff.speedBonus));
            playerSwingDuration = Math.max(0.12, 0.22 * (1 - sEff.swingReduction));
        }
        // 대표 무기에 장착된 보석 버프 반영
        const eqGems = (eqWeapon && Array.isArray(eqWeapon.gems)) ? eqWeapon.gems : [];
        const sapphireCount = eqGems.filter(g => g === 'gem_sapphire').length;
        if (sapphireCount > 0) playerMaxHp = Math.floor(playerMaxHp * (1 + sapphireCount * 0.30));

        if (hasBuff(20)) playerSpeed *= 1.2;
        const topazCount = eqGems.filter(g => g === 'gem_topaz').length;
        if (topazCount > 0) playerSpeed = Math.floor(playerSpeed * (1 + topazCount * 0.20));

        // 몬스터 생성 (미니언들 + 보스)
        const minions = [];
        for (let i = 0; i < stageDef.minionCount; i++) {
            minions.push({
                x: 150 + Math.random() * 380,
                y: 50 + Math.random() * 220,
                hp: stageDef.minionHp,
                maxHp: stageDef.minionHp,
                atk: stageDef.minionAtk,
                icon: stageDef.minionIcon,
                size: 16,
                speed: 40 + Math.random() * 25,
                attackCooldown: Math.random() * 2
            });
        }

        adventureBattleState = {
            active: true,
            stageDef,
            timeLeft: 60.0, // 스테이지당 약 1분
            player: {
                x: 50,
                y: 170,
                hp: playerMaxHp,
                maxHp: playerMaxHp,
                speed: playerSpeed,
                baseSpeed: playerSpeed,
                size: 18,
                atk: Math.max(15, Math.floor(basePlayerPower * 0.8 * (hasBuff(10) ? 1.25 : 1) * (hasBuff(20) ? 1.6 : 1) * (hasRune('r_transcendence') ? 3 : 1))),
                face: 1,
                dashX: 0,
                dashY: 0,
                art: eqWeapon ? weaponIndex(eqWeapon.id) : 0,
                color: wDef ? wDef.color : '#c0c0c0',
                swingTimer: 0,
                swingDuration: playerSwingDuration,
                dashCooldown: 0,
                dashDuration: 0,
                isInvincible: false,
                swordBeamCooldown: 0,
                gemDash: 1 - Math.min(0.6, eqGems.filter(g => g === 'gem_topaz').length * 0.15)
            },
            boss: {
                x: 480,
                y: 170,
                hp: stageDef.bossHp,
                maxHp: stageDef.bossHp,
                atk: stageDef.bossAtk,
                icon: stageDef.bossIcon,
                name: stageDef.bossName,
                color: stageDef.bossColor,
                size: 32,
                speed: 55,
                attackCooldown: 1.5
            },
            minions,
            particles: [],
            projectiles: [],
            telegraphs: [],
            floatingTexts: []
        };

        window.SoundFX.playBuySound();
        showToast(`[${stageDef.name}] 모험 전투 개시!`, 'info');

        $('battle').hidden = false;
        document.body.classList.add('in-battle');
        if (document.activeElement) document.activeElement.blur();
        lastAdvFrameTime = performance.now();
        requestAnimationFrame(adventureLoop);
    }

    let lastAdvFrameTime = performance.now();

    function adventureLoop(now) {
        if (!adventureBattleState) return;
        const dt = Math.min(0.05, (now - lastAdvFrameTime) / 1000);
        lastAdvFrameTime = now;
        updateAdventureBattle(dt);
        if (!adventureBattleState) return;
        window.ForgeScene.battle(adventureBattleState, dt);
        // 세로 화면에서는 전투장이 화면보다 넓으니 주인공을 따라간다
        const canvas = $('adventure-canvas'), spare = canvas.offsetWidth - canvas.parentElement.offsetWidth;
        const follow = Math.max(0, Math.min(spare, adventureBattleState.player.x / 600 * canvas.offsetWidth - canvas.parentElement.offsetWidth / 2));
        canvas.style.transform = spare > 0 ? `translateX(${-Math.round(follow)}px)` : '';
        requestAnimationFrame(adventureLoop);
    }

    function updateAdventureBattle(dt) {
        const b = adventureBattleState;
        if (!b) return;

        b.timeLeft -= dt;
        if (b.timeLeft <= 0) {
            endAdventureBattle(false, '제한시간(60초) 초과로 보스를 격파하지 못했습니다!');
            return;
        }

        const p = b.player;

        // 플레이어 쿨다운 감소
        if (p.dashCooldown > 0) p.dashCooldown -= dt;
        if (p.swordBeamCooldown > 0) p.swordBeamCooldown -= dt;
        if (p.hp <= 0) {
            endAdventureBattle(false, '쓰러졌습니다. 무기를 더 강화해 보세요.');
            return;
        }
        if (p.dashDuration > 0) {
            p.dashDuration -= dt;
            p.isInvincible = true;
            if (p.dashDuration <= 0) {
                p.speed = p.baseSpeed;
                p.isInvincible = false;
            }
        }

        // 플레이어 이동 (WASD)
        let dx = 0;
        let dy = 0;
        if (playerKeys.w) dy -= 1;
        if (playerKeys.s) dy += 1;
        if (playerKeys.a) dx -= 1;
        if (playerKeys.d) dx += 1;

        if (dx !== 0 && dy !== 0) {
            dx *= 0.7071;
            dy *= 0.7071;
        }

        if (stick.x || stick.y) { dx = stick.x; dy = stick.y; }
        p.moving = !!(dx || dy);
        if (dx) p.face = Math.sign(dx);

        // 대시 발동 (Shift 키)
        if (playerKeys.shift && p.dashCooldown <= 0 && (dx !== 0 || dy !== 0)) {
            performPlayerDash(dx, dy);
        }

        // 검기 스킬 발동 (E 키)
        if (playerKeys.e && p.swordBeamCooldown <= 0) {
            performPlayerSwordBeam();
        }

        p.x = Math.max(p.size, Math.min(600 - p.size, p.x + dx * p.speed * dt));
        p.y = Math.max(p.size, Math.min(340 - p.size, p.y + dy * p.speed * dt));

        // 플레이어 공격 쿨다운
        if (p.swingTimer > 0) {
            p.swingTimer -= dt;
        }
        if (playerKeys.space && p.swingTimer <= 0) {
            performPlayerAttack();
        }

        // 투사체 (검기 등) 업데이트
        if (b.projectiles) {
            b.projectiles.forEach(proj => {
                proj.x += proj.vx * dt;
                proj.y += proj.vy * dt;
                proj.life -= dt;

                // 보스 충돌
                const bDist = Math.hypot(b.boss.x - proj.x, b.boss.y - proj.y);
                if (!proj.hitBoss && bDist <= proj.size + b.boss.size) {
                    proj.hitBoss = true;
                    b.boss.hp -= proj.dmg;
                    b.floatingTexts.push({
                        x: b.boss.x,
                        y: b.boss.y - 35,
                        text: `${formatNumber(proj.dmg)}!`,
                        color: '#38bdf8',
                        life: 0.9
                    });
                }
                // 미니언 충돌
                b.minions.forEach(m => {
                    if (m.hp <= 0) return;
                    const mDist = Math.hypot(m.x - proj.x, m.y - proj.y);
                    if (mDist <= proj.size + m.size && !(proj.hitList || (proj.hitList = [])).includes(m)) {
                        proj.hitList.push(m);
                        m.hp -= proj.dmg;
                        b.floatingTexts.push({
                            x: m.x,
                            y: m.y - 20,
                            text: `${formatNumber(proj.dmg)}`,
                            color: '#38bdf8',
                            life: 0.6
                        });
                    }
                });
            });
            b.projectiles = b.projectiles.filter(proj => proj.life > 0 && proj.x >= 0 && proj.x <= 600 && proj.y >= 0 && proj.y <= 340);
        }

        // 보스 특수 바닥 장판(Telegraph) 업데이트
        if (b.telegraphs) {
            b.telegraphs.forEach(t => {
                t.delay -= dt;
                if (t.delay <= 0 && !t.exploded) {
                    t.exploded = true;
                    // 폭발 시 플레이어가 범위 내에 있고 무적 상태가 아니면 데미지
                    const distToPlayer = Math.hypot(p.x - t.x, p.y - t.y);
                    if (distToPlayer <= t.radius && !p.isInvincible) {
                        p.hp -= t.dmg;
                        b.floatingTexts.push({ x: p.x, y: p.y - 25, text: `-${formatNumber(t.dmg)}`, color: '#ef4444', life: 0.9 });
                        window.SoundFX.playAnvilHit(true);
                    }
                }
            });
            b.telegraphs = b.telegraphs.filter(t => t.delay > -0.3);
        }

        // 보스 AI
        const boss = b.boss;
        if (boss.hp > 0) {
            const bdx = p.x - boss.x;
            const bdy = p.y - boss.y;
            const bDist = Math.hypot(bdx, bdy);

            if (bDist > 40) {
                boss.x += (bdx / bDist) * boss.speed * dt;
                boss.y += (bdy / bDist) * boss.speed * dt;
            }

            // 5스테이지 주기 보스: 주기적 바닥 광역기 장판 시전 기믹
            if (b.stageDef.stage % 5 === 0) {
                if (!boss.skillTimer) boss.skillTimer = 4.0;
                boss.skillTimer -= dt;
                if (boss.skillTimer <= 0) {
                    boss.skillTimer = 5.5;
                    b.telegraphs.push({
                        x: p.x,
                        y: p.y,
                        radius: 55,
                        delay: 1.2,
                        dmg: Math.floor(boss.atk * 1.5),
                        exploded: false
                    });
                    b.floatingTexts.push({ x: boss.x, y: boss.y - 45, text: `광역 폭발 경고!`, color: '#f59e0b', life: 1.0 });
                }
            }

            boss.attackCooldown -= dt;
            if (boss.attackCooldown <= 0 && bDist < 55) {
                boss.attackCooldown = 1.2;
                if (!p.isInvincible) {
                    p.hp -= boss.atk;
                    b.floatingTexts.push({ x: p.x, y: p.y - 20, text: `-${formatNumber(boss.atk)}`, color: '#ff3344', life: 0.8 });
                    window.SoundFX.playAnvilHit(true);

                    if (p.hp <= 0) {
                        endAdventureBattle(false, `보스 [${boss.name}]에게 쓰러졌습니다!`);
                        return;
                    }
                } else {
                    b.floatingTexts.push({ x: p.x, y: p.y - 20, text: `회피!`, color: '#38bdf8', life: 0.6 });
                }
            }
        }

        // 미니언 AI
        b.minions.forEach(m => {
            if (m.hp <= 0 || !adventureBattleState) return;
            const mdx = p.x - m.x;
            const mdy = p.y - m.y;
            const mDist = Math.hypot(mdx, mdy);

            if (mDist > 28) {
                m.x += (mdx / mDist) * m.speed * dt;
                m.y += (mdy / mDist) * m.speed * dt;
            }

            m.attackCooldown -= dt;
            if (m.attackCooldown <= 0 && mDist < 35) {
                m.attackCooldown = 1.5;
                if (!p.isInvincible) {
                    p.hp -= m.atk;
                    b.floatingTexts.push({ x: p.x, y: p.y - 15, text: `-${formatNumber(m.atk)}`, color: '#ff7777', life: 0.7 });

                    if (p.hp <= 0) {
                        endAdventureBattle(false, `몬스터 무리에게 쓰러졌습니다!`);
                        return;
                    }
                }
            }
        });

        if (!adventureBattleState) return;
        // 죽은 미니언 정리
        b.minions = b.minions.filter(m => m.hp > 0);

        // 보스 사망 시 승리!
        if (boss.hp <= 0) {
            endAdventureBattle(true, `STAGE ${b.stageDef.stage} 돌파 성공!`);
            return;
        }

        // 파티클 & 텍스트 갱신
        b.floatingTexts.forEach(ft => {
            ft.y -= 30 * dt;
            ft.life -= dt;
        });
        b.floatingTexts = b.floatingTexts.filter(ft => ft.life > 0);

        // HUD UI 바 갱신
        const pHpPct = Math.max(0, Math.min(100, (p.hp / p.maxHp) * 100));
        const bHpPct = Math.max(0, Math.min(100, (boss.hp / boss.maxHp) * 100));

        document.getElementById('arena-player-hp-text').innerText = `체력 ${formatNumber(Math.max(0, p.hp))} / ${formatNumber(p.maxHp)}`;
        document.getElementById('arena-player-hp-bar').style.width = `${pHpPct}%`;

        document.getElementById('arena-boss-hp-label').innerText = `${boss.name} (${Math.floor(bHpPct)}%)`;
        document.getElementById('arena-boss-hp-bar').style.width = `${bHpPct}%`;

        document.getElementById('arena-timer').innerText = b.timeLeft.toFixed(1);
        document.querySelector('#act-dash b').style.width = `${100 - Math.max(0, p.dashCooldown) / 1.8 * 100}%`;
        document.querySelector('#act-beam b').style.width = `${100 - Math.max(0, p.swordBeamCooldown) / 3.5 * 100}%`;
    }

    function performPlayerDash(dx, dy) {
        const b = adventureBattleState;
        if (!b) return;
        const p = b.player;
        p.dashX = dx;
        p.dashY = dy;
        p.dashCooldown = 1.8 * p.gemDash;
        p.dashDuration = 0.25;
        p.speed = p.baseSpeed * 2.8;
        p.isInvincible = true;
        window.SoundFX.playCoinSound();
    }

    function performPlayerSwordBeam() {
        const b = adventureBattleState;
        if (!b) return;
        const p = b.player;
        p.swordBeamCooldown = 3.5;
        window.SoundFX.playAnvilHit(true);

        // 보스를 향하거나 기본 우측으로 날아감
        let dirX = b.boss.x - p.x;
        let dirY = b.boss.y - p.y;
        let dist = Math.hypot(dirX, dirY) || 1;
        dirX /= dist;
        dirY /= dist;

        const beamSpeed = 380;
        b.projectiles.push({
            x: p.x + dirX * 20,
            y: p.y + dirY * 20,
            vx: dirX * beamSpeed,
            vy: dirY * beamSpeed,
            size: 16,
            dmg: Math.floor(p.atk * 1.8),
            life: 1.5,
            hitBoss: false
        });

    }

    function performPlayerAttack() {
        const b = adventureBattleState;
        if (!b) return;

        const p = b.player;
        if (p.swingTimer > 0) return;
        p.swingTimer = p.swingDuration;
        const foes = [b.boss, ...b.minions].map(e => [Math.hypot(e.x - p.x, e.y - p.y), e.x - p.x]).sort((a, c) => a[0] - c[0]);
        if (foes[0][0] < 110 && foes[0][1]) p.face = Math.sign(foes[0][1]);
        window.SoundFX.playAnvilHit(false);

        const attackRange = 70;

        // 보스 타격 판정
        const bDist = Math.hypot(b.boss.x - p.x, b.boss.y - p.y);
        if (bDist <= attackRange + b.boss.size) {
            const isCrit = Math.random() < getCriticalChance();
            let dmg = p.atk;
            if (isCrit) dmg *= 3;

            b.boss.hp -= dmg;
            b.floatingTexts.push({
                x: b.boss.x,
                y: b.boss.y - 30,
                text: `${isCrit ? '강타 ' : ''}${formatNumber(dmg)}!`,
                color: isCrit ? '#ffea00' : '#00e5ff',
                life: 0.8
            });
        }

        // 미니언 타격 판정 (광역 휘두르기)
        b.minions.forEach(m => {
            const mDist = Math.hypot(m.x - p.x, m.y - p.y);
            if (mDist <= attackRange + m.size) {
                m.hp -= p.atk;
                b.floatingTexts.push({
                    x: m.x,
                    y: m.y - 20,
                    text: `${formatNumber(p.atk)}`,
                    color: '#ffffff',
                    life: 0.6
                });
            }
        });
    }

    function endAdventureBattle(isVictory, msg) {
        if (!adventureBattleState) return;

        const stageDef = adventureBattleState.stageDef;
        adventureBattleState.active = false;
        adventureBattleState = null;
        $('battle').hidden = true;
        document.body.classList.remove('in-battle');
        stick.x = stick.y = 0;
        Object.keys(playerKeys).forEach(k => { playerKeys[k] = false; });

        if (isVictory) {
            window.SoundFX.playCraftComplete();
            showToast(`${msg} 골드 +${formatNumber(stageDef.rewardGold)}, 광석 +${formatNumber(stageDef.rewardOre)}`, 'success');

            earnGold(stageDef.rewardGold);
            state.ore += stageDef.rewardOre;
            orderEvent('stage', stageDef.stage);
            window.ForgeScene.celebrate(stageDef.bossColor);

            // RPG 보스 격파 시 보석 원석 드랍 찬스 (30% 확률)
            if (Math.random() < 0.30 && window.GEMS_DATABASE && window.GEMS_DATABASE.length > 0) {
                const randomGem = window.GEMS_DATABASE[Math.floor(Math.random() * window.GEMS_DATABASE.length)];
                state.gems[randomGem.id] = (state.gems[randomGem.id] || 0) + 1;
                showToast(`보스 전리품! [${randomGem.name}] 보석 획득!`, 'success');
            }

            // 최고 클리어 스테이지 갱신
            if (stageDef.stage > (state.adventure.maxClearedStage || 0)) {
                state.adventure.maxClearedStage = stageDef.stage;

                // 5의 배수 스테이지 영구 버프 지급
                if (stageDef.stage % 5 === 0 && !state.adventure.earnedBuffs.includes(stageDef.stage)) {
                    state.adventure.earnedBuffs.push(stageDef.stage);
                    if (stageDef.buffReward) {
                        showToast(`[영구 관문 버프 획득!] ${stageDef.buffReward.title}: ${stageDef.buffReward.desc}`, 'success');
                        window.SoundFX.playLegendaryFanfare();
                    }
                }
            }

            // 다음 스테이지 자동 선택
            state.adventure.currentStage = stageDef.stage + 1;
            refreshWeaponPowers();
        } else {
            showToast(msg, 'warning');
        }

        renderAdventureStageUI();
        updateUI();
        autoSave();
    }



    // ------------------------------------------------------------------------
    // 10. CINEMATIC CUTSCENE (SOL'S RNG STYLE)
    // ------------------------------------------------------------------------

    let cutTimer = null;
    function triggerCinematicCutscene(weapon, enhance = 0) {
        const overlay = $('cutscene-overlay');
        if (overlay.classList.contains('active') || adventureBattleState) return;
        const show = () => {
            setText('cs-subtitle', `${TIER_KO[weapon.tier]} 무기`);
            setText('cs-weapon-name', `${weapon.name}${enhance ? ` +${enhance}` : ''}`);
            $('cs-weapon-name').style.color = weapon.color;
            setText('cs-quote', weapon.lore);
        };
        const close = () => {
            clearTimeout(cutTimer);
            overlay.classList.remove('active');
            overlay.onclick = null;
            setTimeout(() => window.ForgeScene.cutEnd(), 320);
        };
        ['cs-subtitle', 'cs-weapon-name', 'cs-quote'].forEach(id => setText(id, ''));
        window.ForgeScene.cutStart(weaponIndex(weapon.id), weapon.color, n => {
            window.SoundFX.playAnvilHit(n === 3);
            if (n === 3) { show(); window.SoundFX.playLegendaryFanfare(); }
        });
        overlay.classList.add('active');
        cutTimer = setTimeout(close, 5600);
        overlay.onclick = () => $('cs-weapon-name').textContent ? close() : window.ForgeScene.cutSkip();
    }


    // ------------------------------------------------------------------------
    // 11. ITEM DETAIL MODAL
    // ------------------------------------------------------------------------

    function showItemModal(uid) {
        const item = state.inventory.find(i => i.uid === uid), modal = $('item-modal');
        if (!item) return;
        const def = weaponDef(item.id), rune = getRuneDef(item.runeId), equipped = state.equippedWeaponUid === uid;
        setText('modal-tier-badge', `${TIER_KO[def.tier]} 등급`);
        setText('modal-title', `${def.name} +${item.enhancement}`);
        $('modal-title').style.color = def.color;
        $('modal-icon').style.backgroundPosition = spriteAt('wp', weaponIndex(item.id));
        const gems = (item.gems || []).map(id => window.GEMS_DATABASE.find(g => g.id === id).name).join(', ');
        $('modal-stats').innerHTML = [['공격력', formatNumber(item.power)], ['품질', `${item.quality}%`], ['룬', rune ? rune.name : '없음'], ['보석', gems || '없음']].map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('');
        setText('modal-lore', def.lore);
        $('modal-actions').innerHTML = `<button class="buy" ${equipped ? 'disabled' : ''}>${equipped ? '대표 무기' : '대표로 장착'}</button><button>${item.locked ? '잠금 풀기' : '잠그기'}</button><button class="danger" ${item.locked ? 'disabled' : ''}>분해 +${formatNumber(computeWeaponSalvagePrice(def, item.enhancement, item.quality, rune))}</button>`;
        const [equip, lock, sell] = $('modal-actions').children, close = () => modal.classList.add('hidden');
        equip.onclick = () => { equipWeapon(uid); renderInventoryList(); close(); };
        lock.onclick = () => { toggleLockInventoryItem(uid); showItemModal(uid); };
        sell.onclick = () => { salvageInventoryItem(uid); close(); };
        modal.classList.remove('hidden');
        $('modal-close-btn').onclick = close;
        modal.onclick = e => { if (e.target === modal) close(); };
    }

    // ------------------------------------------------------------------------
    // 12. UI RENDERING & COMPONENT SYNC
    // ------------------------------------------------------------------------

    const isPanelOpen = id => $(id).classList.contains('active');
    function updateUI() {
        setText('disp-gold', formatNumber(state.gold));
        setText('disp-ore', formatNumber(state.ore));
        setText('disp-stage', state.adventure.currentStage);
        setText('disp-total-dps', formatNumber(getMercenaryTotalDPS()));
        const pct = Math.min(100, Math.floor(state.forgeProgress));
        setText('forge-pct', `${pct}%`);
        $('forge-bar').style.width = `${pct}%`;
        setText('anvil-power-hint', `+${getHammerProgressPerHit()}%`);
        window.ForgeScene.setProgress(pct / 100);
        const equipped = getEquippedWeapon();
        window.ForgeScene.setEquipped(equipped ? weaponIndex(equipped.id) : -1);
        $('weapon-icon').classList.toggle('none', !lastForged);
        if (lastForged) {
            const def = weaponDef(lastForged.id);
            setText('weapon-tier', `${TIER_KO[def.tier]} 등급`);
            $('weapon-tier').style.color = $('weapon-name').style.color = def.color;
            setText('weapon-name', `${def.name}${lastForged.enhancement ? ` +${lastForged.enhancement}` : ''}`);
            setText('weapon-stats', `공격력 ${formatNumber(lastForged.power)}, 품질 ${lastForged.quality}%`);
            $('weapon-icon').style.backgroundPosition = spriteAt('wp', weaponIndex(lastForged.id));
        }
        setText('inv-count-badge', `${state.inventory.length}/${state.maxInventorySlots}`);
        $('nav-orders').classList.toggle('ready', state.orders.some(o => o.now >= o.goal));
        if (isPanelOpen('tab-upgrades')) updateUpgradeButtonsState();
        if (isPanelOpen('tab-expedition')) updateDungeonButtonsState();
        if (isPanelOpen('tab-blacksmith')) updateBlacksmithUI();
        if (isPanelOpen('tab-runes')) updateRuneUI();
        if (isPanelOpen('tab-orders')) {
            const signature = JSON.stringify(state.orders);
            if ($('orders-list').dataset.signature !== signature) { $('orders-list').dataset.signature = signature; renderOrders(); }
        }
    }

    function updateRuneUI() {
        const item = state.inventory.find(i => i.uid === $('rune-target-select').value), rune = getRuneDef(item ? item.runeId : state.activeRuneId);
        setText('active-rune-name', rune ? rune.name : '새겨진 룬 없음');
        $('active-rune-name').style.color = rune ? rune.color : '';
        setText('active-rune-desc', rune ? rune.desc : '룬을 새기면 공격력이 크게 오릅니다.');
        $('active-rune-icon').style.backgroundPosition = spriteAt('ui', rune ? UI.rune + window.RUNES_DATABASE.indexOf(rune) : UI.order);
        $('roll-rune-btn').disabled = state.ore < 50;
    }

    // ------------------------------------------------------------------------
    // 13. DYNAMIC COMPONENT RENDERERS
    // ------------------------------------------------------------------------

    // 다음에 살 수 있는 시설 두 개까지만 미리 보여 준다
    function renderUpgradesList() {
        const list = window.UPGRADES_DATABASE, reach = list.reduce((n, d, i) => (state.upgrades[d.id] > 0 || state.gold >= d.baseCost * 0.5 ? i : n), 0) + 2;
        $('upgrades-list').dataset.reach = reach;
        $('upgrades-list').innerHTML = list.slice(0, reach + 1).map((def, i) => `<div class="card-row">${sprite('ui', UI.upgrade + i)}<div class="grow"><b>${def.title} <span class="lv" id="upg-lvl-${def.id}"></span></b><small>${def.desc}</small></div><button class="buy buy-upg-btn" id="upg-btn-${def.id}" data-id="${def.id}"></button></div>`).join('');
        updateUpgradeButtonsState();
    }

    function updateUpgradeButtonsState() {
        window.UPGRADES_DATABASE.forEach((def, i) => {
            const level = state.upgrades[def.id] || 0, cost = upgradeCost(def, level), isMax = level >= def.maxLevel, btn = $(`upg-btn-${def.id}`);
            if (!btn) {
                if (state.gold >= def.baseCost * 0.5 && i <= Number($('upgrades-list').dataset.reach) + 2) renderUpgradesList();
                return;
            }
            btn.disabled = isMax || state.gold < cost;
            setText(btn.id, isMax ? '최고' : formatNumber(cost));
            setText(`upg-lvl-${def.id}`, `${level} / ${def.maxLevel}`);
        });
    }

    function renderInventoryList() {
        const sortBy = $('inv-sort-select').value, tier = item => TIER_ORDER[weaponDef(item.id).tier];
        const items = [...state.inventory].sort((a, b) => sortBy === 'enhance' ? b.enhancement - a.enhancement : sortBy === 'recent' ? b.forgedAt - a.forgedAt : sortBy === 'tier' ? tier(b) - tier(a) || b.power - a.power : b.power - a.power);
        $('inventory-grid').innerHTML = items.map(item => {
            const def = weaponDef(item.id), rune = getRuneDef(item.runeId), gems = (item.gems || []).map(id => sprite('ui', UI.gem + window.GEMS_DATABASE.findIndex(g => g.id === id), 'tiny')).join('');
            return `<button class="slot ${item.uid === state.equippedWeaponUid ? 'equipped' : ''}" data-uid="${item.uid}" style="--c:${def.color}">${item.enhancement ? `<em>+${item.enhancement}</em>` : ''}${item.locked ? sprite('ui', UI.lock, 'half lock') : ''}${sprite('wp', weaponIndex(item.id))}<span class="gems">${gems}</span><b>${def.name}</b><small>${formatNumber(item.power)}</small>${rune ? `<small style="color:${rune.color}">${rune.name}</small>` : ''}</button>`;
        }).join('') || '<div class="empty">가방이 비었습니다. 모루를 두드려 무기를 만드세요.</div>';
        const item = getEquippedWeapon(), def = item && weaponDef(item.id), rune = item && getRuneDef(item.runeId);
        $('equipped-weapon-display').innerHTML = item ? `<div class="card-row">${sprite('wp', weaponIndex(item.id))}<div class="grow"><small>대표 무기</small><b style="color:${def.color}">${def.name} +${item.enhancement}</b><small>공격력 ${formatNumber(item.power)}${rune ? `, ${rune.name}` : ''}</small></div></div>` : '';
        setText('inv-count-badge', `${state.inventory.length}/${state.maxInventorySlots}`);
    }

    function renderCodexList() {
        const all = window.WEAPONS_DATABASE, found = Object.keys(state.codex).length;
        $('codex-head').innerHTML = `발견 ${found} / ${all.length}, 공격력 +${Math.round((getCodexBonusMultiplier() - 1) * 100)}%<small>같은 무기를 10, 100, 1,000번 만들면 별을 얻습니다</small>`;
        $('codex-grid').innerHTML = all.map((w, i) => `<button data-i="${i}" class="${state.codex[w.id] ? '' : 'unk'}" ${state.codex[w.id] ? `style="--c:${w.color}"` : ''} aria-label="${state.codex[w.id] ? w.name : '미발견'}">${sprite('wp', i)}<span>${''.repeat(starsOf(state.codex[w.id]))}</span></button>`).join('');
    }
    // 지금 시설로 실제로 나올 확률
    function realChance(target) {
        const weight = w => w.weight * (w.tier === 'Common' ? 1 : getCelestialDestinyMult() * (w.tier === 'Uncommon' ? 1 : getAncientWhisperMult()));
        return weight(target) / window.WEAPONS_DATABASE.reduce((n, w) => n + weight(w), 0);
    }
    function showCodexInfo(i) {
        const w = window.WEAPONS_DATABASE[i], record = state.codex[w.id], odds = Math.max(1, Math.round(1 / realChance(w))).toLocaleString(), box = $('codex-info');
        box.innerHTML = '<b></b><span></span>';
        box.firstChild.textContent = record ? `${w.name} (${TIER_KO[w.tier]})` : `??? (${TIER_KO[w.tier]})`;
        box.firstChild.style.color = w.color;
        box.lastChild.textContent = record ? `${w.lore} ${record.timesForged.toLocaleString()}번 제작, 최고 +${record.maxEnhance}, 현재 확률 1/${odds}` : `아직 만들지 못한 무기입니다. 현재 확률 1/${odds}`;
    }

    function renderDungeonsList() {
        const opened = window.DUNGEONS_DATABASE.filter(d => state.dungeons[d.id] > 0).length;
        $('dungeon-list').dataset.opened = opened;
        $('dungeon-list').innerHTML = window.DUNGEONS_DATABASE.slice(0, opened + 2).map((d, i) => `<div class="card-row ${state.dungeons[d.id] > 0 ? '' : 'off'}">${sprite('ui', UI.dungeon + i)}<div class="grow"><b>${d.name} <span class="lv" id="dungeon-lv-${d.id}"></span></b><small>${d.desc}</small><small class="cy" id="dungeon-out-${d.id}"></small></div><button class="buy buy-upg-btn" id="dungeon-btn-${d.id}" data-id="${d.id}"></button></div>`).join('');
        updateDungeonButtonsState();
    }

    function updateDungeonButtonsState() {
        if (Number($('dungeon-list').dataset.opened) !== window.DUNGEONS_DATABASE.filter(d => state.dungeons[d.id] > 0).length) return renderDungeonsList();
        const power = getMercenaryTotalDPS(), income = getPassiveIncome();
        window.DUNGEONS_DATABASE.forEach(d => {
            const btn = $(`dungeon-btn-${d.id}`), level = state.dungeons[d.id] || 0, cost = dungeonCost(d, level), ready = level > 0 || power >= d.reqPower;
            if (!btn) return;
            btn.disabled = !ready || state.gold < cost;
            setText(btn.id, formatNumber(cost));
            setText(`dungeon-lv-${d.id}`, level ? `${level}단계` : '');
            setText(`dungeon-out-${d.id}`, ready ? `초당 골드 ${formatNumber(d.goldPerSec * dungeonYield(Math.max(1, level)))}, 광석 ${(d.orePerSec * Math.sqrt(dungeonYield(Math.max(1, level)))).toFixed(2)}` : `전투력 ${formatNumber(d.reqPower)} 필요`);
        });
        setText('exp-passive-income', `골드 ${formatNumber(income.gold)}`);
        setText('exp-passive-ore', `광석 ${income.ore.toFixed(1)}`);
    }

    // ------------------------------------------------------------------------
    // 14. SAVE & LOAD SYSTEM (LOCALSTORAGE)
    // ------------------------------------------------------------------------

    function autoSave() {
        try {
            state.lastSaveTimestamp = Date.now();
            localStorage.setItem(SAVE_KEY, JSON.stringify(state));
        } catch (e) {
            console.error('Save failed:', e);
        }
    }

    function loadGame() {
        try {
            const raw = localStorage.getItem(SAVE_KEY);
            if (!raw) return;
            const parsed = JSON.parse(raw);
            if (parsed && typeof parsed === 'object') {
                state = Object.assign({}, defaultState, parsed);
                // 중첩 객체 깊은 병합
                state.upgrades = Object.assign({}, defaultState.upgrades, parsed.upgrades || {});
                state.dungeons = Object.assign({}, defaultState.dungeons, parsed.dungeons || {});
                state.codex = Object.assign({}, parsed.codex || {});
                state.inventory = Array.isArray(parsed.inventory) ? parsed.inventory : [];
                state.settings = Object.assign({}, defaultState.settings, parsed.settings || {});
                state.autoFilter = Object.assign({}, defaultState.autoFilter, parsed.autoFilter || {});
                state.gems = Object.assign({}, defaultState.gems, parsed.gems || {});
                state.orders = Array.isArray(parsed.orders) ? parsed.orders : [];
                state.adventure = Object.assign({}, defaultState.adventure, parsed.adventure || {});
                state.isCraftingComplete = false;
                refreshWeaponPowers();
                const away = Math.min(8 * 3600, (Date.now() - (parsed.lastSaveTimestamp || Date.now())) / 1000), income = getPassiveIncome();
                if (away > 60 && income.gold > 0) {
                    state.gold += income.gold * away / 2;
                    state.ore += income.ore * away / 2;
                    showToast(`자리를 비운 ${away >= 3600 ? `${(away / 3600).toFixed(1)}시간` : `${Math.round(away / 60)}분`} 동안 원정대가 골드 ${formatNumber(income.gold * away / 2)}, 광석 ${formatNumber(income.ore * away / 2)}을 모았습니다`, 'success');
                }
            }
        } catch (e) {
            console.error('Load failed:', e);
        }
    }

    function hardResetGame() {
        if (!confirm('정말로 모든 진행 상황을 완전히 삭제하고 초기화하시겠습니까?')) return;
        if (!confirm('경고: 복구할 수 없습니다. 모든 무기와 도감 기록이 사라집니다.')) return;

        localStorage.removeItem(SAVE_KEY);
        location.reload();
    }

    // ------------------------------------------------------------------------
    // 15. MAIN TICK GAME LOOP (PASSIVE REVENUE & AUTO-HAMMER)
    // ------------------------------------------------------------------------

    let lastTickTime = performance.now();
    let autoHammerAccumulator = 0;
    let lastUiTime = 0;

    function gameLoop(currentTime) {
        const dt = (currentTime - lastTickTime) / 1000;
        lastTickTime = currentTime;

        // 원정대 초당 자동 생산 (화면이 꺼져 있던 시간은 절반만)
        const income = getPassiveIncome(), passiveTime = dt > 5 ? Math.min(8 * 3600, dt) / 2 : dt;
        if (income.gold > 0) earnGold(income.gold * passiveTime);
        state.ore += income.ore * passiveTime;

        // 자동 풀무질 타격 (Auto Hammer - 토글이 ON일 때만 작동)
        if (state.settings.autoHammer && !adventureBattleState) {
            autoHammerAccumulator += dt;
            const interval = getAutoBellowsInterval();
            if (autoHammerAccumulator >= interval) {
                autoHammerAccumulator = 0;
                strikeAnvil(null);
            }
        } else {
            autoHammerAccumulator = 0; // OFF일 때는 누적 타이머 리셋
        }

        if (currentTime - lastUiTime > 100) {
            lastUiTime = currentTime;
            updateUI();
        }
        requestAnimationFrame(gameLoop);
    }

    // ------------------------------------------------------------------------
    // 16. EVENT LISTENERS INITIALIZATION
    // ------------------------------------------------------------------------

    window.addEventListener('DOMContentLoaded', () => {
        // 1. 세이브 데이터 로드
        loadGame();
        fillOrders();

        // 2. 모루 타격
        const anvilBtn = document.getElementById('anvil-btn');
        if (anvilBtn) {
            anvilBtn.addEventListener('pointerdown', () => strikeAnvil());
            anvilBtn.addEventListener('click', e => { if (e.detail === 0) strikeAnvil(); }); // 키보드로 눌렀을 때
        }

        $('auto-hammer').checked = state.settings.autoHammer;
        $('auto-hammer').onchange = e => { state.settings.autoHammer = e.target.checked; autoHammerAccumulator = 0; autoSave(); };

        // 5. 룬 인챈트
        const rollRuneBtn = document.getElementById('roll-rune-btn');
        if (rollRuneBtn) {
            rollRuneBtn.addEventListener('click', () => rollRune());
        }

        // 5-1. 룬 자동 인챈트 토글 버튼
        const autoRuneToggleBtn = document.getElementById('auto-rune-toggle-btn');
        if (autoRuneToggleBtn) {
            autoRuneToggleBtn.addEventListener('click', () => {
                if (isAutoRuneActive) {
                    stopAutoRune();
                } else {
                    startAutoRune();
                }
            });
        }

        // 7. 설정
        for (const [id, key] of [['set-toast', 'showCraftToast'], ['set-cutscene', 'showCutscene'], ['set-sound', 'sound']]) {
            $(id).checked = state.settings[key] !== false;
            $(id).onchange = e => {
                state.settings[key] = e.target.checked;
                if (key === 'sound' && window.SoundFX.toggleMute() === e.target.checked) window.SoundFX.toggleMute();
                autoSave();
            };
        }
        if (state.settings.sound === false && !window.SoundFX.toggleMute()) window.SoundFX.toggleMute();
        $('save-btn').onclick = () => { autoSave(); showToast('저장했습니다', 'success'); };
        $('orders-list').addEventListener('click', e => { const btn = e.target.closest('[data-order]'); if (btn) claimOrder(Number(btn.dataset.order)); });
        $('inventory-grid').addEventListener('click', e => { const slot = e.target.closest('[data-uid]'); if (slot) showItemModal(slot.dataset.uid); });
        $('codex-grid').addEventListener('click', e => { const cell = e.target.closest('[data-i]'); if (cell) showCodexInfo(Number(cell.dataset.i)); });
        $('auto-rune-target-tier').innerHTML = [...window.RUNES_DATABASE].slice(2).reverse().map(rune => `<option value="${rune.id}">${rune.name} 이상</option>`).join('');

        const hardResetBtn = document.getElementById('hard-reset-btn');
        if (hardResetBtn) {
            hardResetBtn.addEventListener('click', hardResetGame);
        }

        // 8. 잠금 외 모두 판매 버튼
        const sellUnlockedBtn = document.getElementById('inv-sell-unlocked-btn');
        if (sellUnlockedBtn) {
            sellUnlockedBtn.addEventListener('click', salvageAllUnlockedItems);
        }

        // 9. 탭 네비게이션
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
                document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
                btn.classList.add('active');
                const targetId = btn.getAttribute('data-tab');
                const targetEl = document.getElementById(targetId);
                if (targetEl) targetEl.classList.add('active');

                // 탭 전환 시 필요한 목록 즉시 최신화
                if (targetId === 'tab-upgrades') renderUpgradesList();
                if (targetId === 'tab-blacksmith') renderBlacksmithSelector();
                if (targetId === 'tab-inventory') renderInventoryList();
                if (targetId === 'tab-codex') renderCodexList();
                if (targetId === 'tab-runes') renderRuneTargetSelector();
                if (targetId === 'tab-expedition') renderDungeonsList();
                if (targetId === 'tab-adventure') renderAdventureStageUI();
                if (targetId === 'tab-orders') renderOrders();
                if (targetId === 'tab-ranking') { syncRankings(true); }
                updateUI();
            });
        });

        // 9-1. 업그레이드 및 던전 이벤트 위임 (이벤트 누락 방지 & 고속 클릭 보장)
        const upgradesListEl = document.getElementById('upgrades-list');
        if (upgradesListEl) {
            upgradesListEl.addEventListener('click', (e) => {
                const btn = e.target.closest('.buy-upg-btn');
                if (btn && !btn.disabled) {
                    const upgId = btn.getAttribute('data-id');
                    if (upgId) buyUpgrade(upgId);
                }
            });
        }

        const dungeonListEl = document.getElementById('dungeon-list');
        if (dungeonListEl) {
            dungeonListEl.addEventListener('click', (e) => {
                const btn = e.target.closest('.buy-upg-btn');
                if (btn && !btn.disabled) {
                    const dunId = btn.getAttribute('data-id');
                    if (dunId) unlockDungeon(dunId);
                }
            });
        }

        // 9-2. 스마트 자동 분류 (Auto-Filter) 입력 이벤트 바인딩
        initAutoFilterControls();

        // 9-3. 최초 업그레이드, 인벤토리, 도감, 던전 UI 빌드
        renderUpgradesList();
        initRankingSystem();
        renderBlacksmithSelector();
        renderInventoryList();
        renderCodexList();
        renderDungeonsList();
        renderRuneTargetSelector();

        // 9-3-1. 대장장이 셀렉터 및 강화 실행 버튼 바인딩
        const smithSel = document.getElementById('smith-target-select');
        if (smithSel) {
            smithSel.addEventListener('change', updateBlacksmithUI);
        }
        const smithBtn = document.getElementById('smith-enhance-btn');
        if (smithBtn) {
            smithBtn.addEventListener('click', executeBlacksmithEnhance);
        }

        // 보석 소켓 슬롯 및 가공소 이벤트 위임
        const gemContainer = $('tab-blacksmith');
        if (gemContainer) {
            gemContainer.addEventListener('click', (e) => {
                const craftBtn = e.target.closest('.craft-gem-btn');
                if (craftBtn) {
                    const gemId = craftBtn.getAttribute('data-id');
                    if (gemId) craftGemstone(gemId);
                    return;
                }

                const equipBtn = e.target.closest('.equip-gem-btn');
                if (equipBtn) {
                    const gemId = equipBtn.getAttribute('data-id');
                    if (gemId) equipGemToTargetWeapon(gemId);
                    return;
                }

                const removeBtn = e.target.closest('.remove-gem-btn');
                if (removeBtn) {
                    const slot = parseInt(removeBtn.getAttribute('data-slot'), 10);
                    if (!isNaN(slot)) removeGemFromTargetWeapon(slot);
                    return;
                }
            });
        }

        // 9-4. 룬 각인 대상 무기 셀렉터 변경 시 프리뷰 즉시 업데이트
        const runeTargetSel = document.getElementById('rune-target-select');
        if (runeTargetSel) {
            runeTargetSel.addEventListener('change', updateUI);
        }

        // 9-5. 실시간 모험 (RPG) 컨트롤 버튼 및 키보드 조작 바인딩
        const prevStageBtn = document.getElementById('adv-prev-stage-btn');
        if (prevStageBtn) {
            prevStageBtn.addEventListener('click', () => {
                selectAdventureStage((state.adventure.currentStage || 1) - 1);
            });
        }

        const nextStageBtn = document.getElementById('adv-next-stage-btn');
        if (nextStageBtn) {
            nextStageBtn.addEventListener('click', () => {
                selectAdventureStage((state.adventure.currentStage || 1) + 1);
            });
        }

        const startBattleBtn = document.getElementById('adv-start-battle-btn');
        if (startBattleBtn) {
            startBattleBtn.addEventListener('click', startAdventureBattle);
        }

        const giveupBtn = document.getElementById('adv-giveup-btn');
        if (giveupBtn) {
            giveupBtn.addEventListener('click', () => {
                if (adventureBattleState && adventureBattleState.active) {
                    endAdventureBattle(false, '전투에서 퇴각했습니다.');
                }
            });
        }

        // 터치 조작: 왼쪽 조이스틱, 오른쪽 버튼 (누르고 있으면 계속 공격)
        const pad = $('stick'), knob = pad.firstElementChild;
        const moveStick = e => {
            const box = pad.getBoundingClientRect();
            let x = (e.clientX - box.left - box.width / 2) / 44, y = (e.clientY - box.top - box.height / 2) / 44;
            const len = Math.hypot(x, y);
            if (len > 1) { x /= len; y /= len; }
            stick.x = len < 0.2 ? 0 : x;
            stick.y = len < 0.2 ? 0 : y;
            knob.style.transform = `translate(${x * 34}px, ${y * 34}px)`;
        };
        const dropStick = () => { stick.x = stick.y = 0; knob.style.transform = ''; };
        pad.addEventListener('pointerdown', e => { pad.setPointerCapture(e.pointerId); moveStick(e); });
        pad.addEventListener('pointermove', e => { if (pad.hasPointerCapture(e.pointerId)) moveStick(e); });
        pad.addEventListener('pointerup', dropStick);
        pad.addEventListener('pointercancel', dropStick);
        for (const [id, key] of [['act-attack', 'space'], ['act-dash', 'shift'], ['act-beam', 'e'], ['adventure-canvas', 'space']]) {
            $(id).addEventListener('pointerdown', e => { playerKeys[key] = true; e.preventDefault(); });
            for (const type of ['pointerup', 'pointercancel', 'pointerleave']) $(id).addEventListener(type, () => { playerKeys[key] = false; });
        }

        // 키보드 이벤트 (WASD + Space + Shift + E)
        window.addEventListener('keydown', (e) => {
            // RPG 전투 활성 상태일 때 Space, Shift, E 또는 방향키/WASD 기본 동작(스크롤, 포커스된 버튼 재클릭 등) 방지
            const isMovementOrActionKey = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight', 'Space', 'ShiftLeft', 'ShiftRight', 'KeyE'].includes(e.code);
            if (isMovementOrActionKey && adventureBattleState && adventureBattleState.active) {
                e.preventDefault();
            }

            const k = e.key.toLowerCase();
            if (k === 'w' || e.key === 'ArrowUp') playerKeys.w = true;
            if (k === 'a' || e.key === 'ArrowLeft') playerKeys.a = true;
            if (k === 's' || e.key === 'ArrowDown') playerKeys.s = true;
            if (k === 'd' || e.key === 'ArrowRight') playerKeys.d = true;
            if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
                playerKeys.shift = true;
            }
            if (e.code === 'KeyE') {
                playerKeys.e = true;
            }
            if (e.code === 'Space') {
                playerKeys.space = true;
                if (adventureBattleState) performPlayerAttack();
            }
        });

        window.addEventListener('keyup', (e) => {
            const k = e.key.toLowerCase();
            if (k === 'w' || e.key === 'ArrowUp') playerKeys.w = false;
            if (k === 'a' || e.key === 'ArrowLeft') playerKeys.a = false;
            if (k === 's' || e.key === 'ArrowDown') playerKeys.s = false;
            if (k === 'd' || e.key === 'ArrowRight') playerKeys.d = false;
            if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
                playerKeys.shift = false;
            }
            if (e.code === 'KeyE') {
                playerKeys.e = false;
            }
            if (e.code === 'Space') {
                playerKeys.space = false;
            }
        });

        renderAdventureStageUI();

        // 10. 인벤토리 정렬 필터 변경
        const sortSelect = document.getElementById('inv-sort-select');
        if (sortSelect) {
            sortSelect.addEventListener('change', renderInventoryList);
        }

        // 11. 룬 목록
        const runeTotal = window.RUNES_DATABASE.reduce((n, rune) => n + rune.weight, 0);
        $('rune-collection-list').innerHTML = window.RUNES_DATABASE.map((rune, i) => `<div class="card-row">${sprite('ui', UI.rune + i)}<div class="grow"><b style="color:${rune.color}">${rune.name}</b><small>${rune.desc}</small></div><small>${(rune.weight / runeTotal * 100).toFixed(rune.weight < 0.1 ? 3 : 1)}%</small></div>`).join('');

        // 12. 랭킹 시스템
        const RANK_ID_KEY = 'infiniteForge_playerId';
        const RANK_NAME_KEY = 'infiniteForge_nickname';
        let lastRankSync = 0;

        function getPlayerId() {
            let id = localStorage.getItem(RANK_ID_KEY);
            if (!id) {
                id = 'forge_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
                localStorage.setItem(RANK_ID_KEY, id);
            }
            return id;
        }

        function getBestWeaponRecord() {
            let best = getEquippedWeapon();
            for (const item of state.inventory) {
                if (!best || (item.power || 0) > (best.power || 0)) best = item;
            }
            if (!best) return { bestPower: 0, weaponName: '없음' };
            const def = weaponDef(best.id);
            const name = def ? `${def.name}${best.enhancement ? ` +${best.enhancement}` : ''}` : '무기';
            return { bestPower: Math.floor(best.power || 0), weaponName: name };
        }

        function renderRankingsList(list) {
            const box = $('ranking-list');
            if (!box) return;
            if (!Array.isArray(list) || !list.length) {
                box.innerHTML = '<div class="empty">등록된 랭킹 기록이 없습니다.</div>';
                return;
            }
            const myId = getPlayerId();
            const sortBy = ($('rank-sort-select') && $('rank-sort-select').value) || 'bestPower';
            box.innerHTML = list.map((r, i) => {
                const isMe = r.playerId === myId;
                const val = sortBy === 'gold' ? `${formatNumber(r.gold || 0)} 골드` : `공격력 ${formatNumber(r.bestPower || 0)}`;
                const sub = sortBy === 'gold' ? `최고 무기: ${r.weaponName || '없음'}` : `${r.weaponName || '없음'} · ${formatNumber(r.gold || 0)} 골드`;
                return `<div class="card-row"${isMe ? ' style="box-shadow:inset 0 0 0 2px var(--gold)"' : ''}><b>#${i + 1}</b><div class="grow"><b>${String(r.nickname || '익명').replace(/[<>&]/g, '')}</b><small>${sub}</small></div><b>${val}</b></div>`;
            }).join('');
        }

        async function fetchRankings() {
            if (window.location.protocol === 'file:') return;
            const sortBy = ($('rank-sort-select') && $('rank-sort-select').value) || 'bestPower';
            try {
                const res = await fetch(`/api/rankings?sort=${encodeURIComponent(sortBy)}`);
                if (res.ok) renderRankingsList(await res.json());
            } catch { /* offline */ }
        }

        async function syncRankings(force = false) {
            if (window.location.protocol === 'file:') {
                const box = $('ranking-list');
                if (box) box.innerHTML = '<div class="empty">로컬 파일(file://)에서는 랭킹 서버에 연결할 수 없습니다.</div>';
                return;
            }
            const now = Date.now();
            if (!force && now - lastRankSync < 15000) return;
            lastRankSync = now;
            const input = $('rank-nickname-input');
            const nickname = ((input && input.value) || localStorage.getItem(RANK_NAME_KEY) || '대장장이').trim().slice(0, 16) || '대장장이';
            localStorage.setItem(RANK_NAME_KEY, nickname);
            if (input && !input.value) input.value = nickname;
            const { bestPower, weaponName } = getBestWeaponRecord();
            const sortBy = ($('rank-sort-select') && $('rank-sort-select').value) || 'bestPower';
            try {
                const res = await fetch('/api/rankings', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ playerId: getPlayerId(), nickname, bestPower, gold: Math.floor(state.gold || 0), weaponName, sort: sortBy })
                });
                if (res.ok) {
                    const data = await res.json();
                    if (data.rankings) renderRankingsList(data.rankings);
                } else {
                    await fetchRankings();
                }
            } catch {
                await fetchRankings();
            }
        }

        function initRankingSystem() {
            const input = $('rank-nickname-input');
            if (input) input.value = localStorage.getItem(RANK_NAME_KEY) || '대장장이';
            const saveBtn = $('rank-save-btn');
            if (saveBtn) saveBtn.addEventListener('click', () => { syncRankings(true); showToast('랭킹 기록을 갱신했습니다.', 'success'); });
            const refreshBtn = $('rank-refresh-btn');
            if (refreshBtn) refreshBtn.addEventListener('click', fetchRankings);
            const sortSel = $('rank-sort-select');
            if (sortSel) sortSel.addEventListener('change', fetchRankings);
            setInterval(() => syncRankings(false), 20000);
        }

        // 10초 주기 자동 저장
        setInterval(autoSave, 10000);

        // 첫 프레임 UI 업데이트 및 루프 개시
        updateUI();
        requestAnimationFrame(gameLoop);
    });

})();
