import Phaser from 'phaser';
import { createMonsterImage } from '../utils/monsterVisuals.js';
import { separateEntities } from '../utils/entityMovement.js';

import {
    GAME,
    WORLD,
    ENEMY,
    GRAPHICS
} from '../config/gameConstants.js';

import {
    MELEE_MONSTERS,
    RANGED_MONSTERS
} from '../data/monsterData.js';

// 적 몬스터 체력바 생성
function createEnemyHealthBar(scene, enemy) {
    const width = GRAPHICS.ENEMY_HP_BAR_WIDTH;
    const height = GRAPHICS.ENEMY_HP_BAR_HEIGHT;

    const x = enemy.x - width / 2;
    const y = enemy.y - GRAPHICS.ENEMY_HP_BAR_OFFSET_Y;

    // 체력바 배경
    enemy.healthBarBg = scene.add.rectangle(
        x - 1,
        y,
        width + 2,
        height + 2,
        GRAPHICS.ENEMY_HP_BAR_BG_COLOR
    )
        .setOrigin(0, 0.5)
        .setDepth(4);

    // 실제 체력 표시
    enemy.healthBar = scene.add.rectangle(
        x,
        y,
        width,
        height,
        GRAPHICS.ENEMY_HP_BAR_COLOR
    )
        .setOrigin(0, 0.5)
        .setDepth(5);

    // 적 몬스터 제거 시 체력바도 함께 제거
    enemy.once('destroy', () => {
        if (enemy.healthBarBg?.active) {
            enemy.healthBarBg.destroy();
        }

        if (enemy.healthBar?.active) {
            enemy.healthBar.destroy();
        }
    });
}

// 적 몬스터 생성
export function spawnEnemy(scene) {
    let spawnX = 0;
    let spawnY = 0;
    let validPosition = false;

    // 플레이어 기준 현재 카메라 영역 계산
    const cameraX = Phaser.Math.Clamp(
        scene.player.x - GAME.WIDTH / 2,
        0,
        WORLD.WIDTH - GAME.WIDTH
    );

    const cameraY = Phaser.Math.Clamp(
        scene.player.y - GAME.HEIGHT / 2,
        0,
        WORLD.HEIGHT - GAME.HEIGHT
    );

    // 최대 30번까지 적 생성 위치 탐색
    for (let attempt = 0; attempt < 30; attempt++) {
        // 무작위 방향 결정
        const angle = Math.random() * Math.PI * 2;

        // 플레이어와의 생성 거리 결정
        const distance = Phaser.Math.Between(
            ENEMY.SPAWN_MIN_DISTANCE,
            ENEMY.SPAWN_MAX_DISTANCE
        );

        // 플레이어 위치를 기준으로 생성 좌표 계산
        const x = scene.player.x + Math.cos(angle) * distance;
        const y = scene.player.y + Math.sin(angle) * distance;

        // 월드 경계를 벗어나는 위치 제외
        if (
            x < ENEMY.SPAWN_PADDING ||
            x > WORLD.WIDTH - ENEMY.SPAWN_PADDING ||
            y < ENEMY.SPAWN_PADDING ||
            y > WORLD.HEIGHT - ENEMY.SPAWN_PADDING
        ) {
            continue;
        }

        // 현재 화면 안에 보이는 위치 제외
        const isInsideScreen =
            x >= cameraX - ENEMY.SPAWN_PADDING &&
            x <= cameraX + GAME.WIDTH + ENEMY.SPAWN_PADDING &&
            y >= cameraY - ENEMY.SPAWN_PADDING &&
            y <= cameraY + GAME.HEIGHT + ENEMY.SPAWN_PADDING;

        if (isInsideScreen) continue;

        // 다른 적과 최소 간격 유지
        const tooCloseToEnemy = scene.enemies.some(enemy => {
            return enemy.active &&
                Phaser.Math.Distance.Between(
                    x, y, enemy.x, enemy.y
                ) < ENEMY.SPAWN_ENEMY_DISTANCE;
        });

        if (!tooCloseToEnemy) {
            spawnX = x;
            spawnY = y;
            validPosition = true;
            break;
        }
    }

    // 적당한 위치를 찾지 못했다면 생성 건너뛰기
    if (!validPosition) return;

    const enemy = scene.add.circle(
        spawnX,
        spawnY,
        15,
        0xff6b6b
    );

    enemy.maxHp = ENEMY.MAX_HP;
    enemy.hp = enemy.maxHp;
    enemy.lastAttackTime = 0;

    // 몬스터 종류 결정
    enemy.monsterType = Math.random() < 0.5
        ? 'melee'
        : 'ranged';

    // 몬스터 종류에 맞는 목록 선택
    const monsterList =
        enemy.monsterType === 'melee'
            ? MELEE_MONSTERS
            : RANGED_MONSTERS;

    // 목록에서 몬스터 한 마리 랜덤 선택
    enemy.monsterKey = Phaser.Utils.Array.GetRandom(
        monsterList
    );

    // 몬스터 종류에 따라 색상 구분
    if (enemy.monsterType === 'melee') {
        enemy.setFillStyle(0xff6b6b);
    } else {
        enemy.setFillStyle(0xb388ff);
    }

    // 적 몬스터 이미지 생성 및 빨간색 발광 효과
    enemy.monsterImage = createMonsterImage(
        scene,
        enemy,
        {
            size: 48,
            glowColor: 0xff3333,
            glowStrength: 4
        }
    );

    // 이미지가 있는 적은 기존 원을 숨김
    if (enemy.monsterImage) {
        enemy.setAlpha(0);
    }

    // 적 몬스터 체력바 생성
    createEnemyHealthBar(scene, enemy);

    scene.enemies.push(enemy);

    // 기존 코드와의 호환성 유지
    scene.enemy = enemy;
}

// 적 몬스터 추적 및 공격
export function updateEnemies(scene, time, dt) {
    for (const enemy of scene.enemies) {
        if (!enemy.active) continue;

        const enemyDirection = new Phaser.Math.Vector2(
            scene.player.x - enemy.x,
            scene.player.y - enemy.y
        );

        const distance = enemyDirection.length();

        // 몬스터 종류에 따라 목표 거리 설정
        const targetDistance =
            enemy.monsterType === 'ranged' ? ENEMY.RANGED_DISTANCE : ENEMY.MELEE_DISTANCE;

        if (distance > targetDistance) {
            enemyDirection.normalize();

            const moveDistance = Math.min(
                ENEMY.MOVE_SPEED * dt,
                distance - targetDistance
            );

            enemy.x += enemyDirection.x * moveDistance;
            enemy.y += enemyDirection.y * moveDistance;
        }

        // 몬스터 이미지 이동 애니메이션
        if (enemy.monsterImage) {
            let enemyBounce = 0;

            // 근접형 몬스터 이동 효과
            if (
                enemy.monsterType === 'melee' &&
                distance > targetDistance
            ) {
                enemyBounce = Math.abs(
                    Math.sin(time * 0.015 + enemy.lastAttackTime)
                ) * 2;
            }

            // 원거리형 몬스터 부유 효과
            if (enemy.monsterType === 'ranged') {
                enemyBounce = Math.sin(time * 0.005) * 2;
            }

            enemy.monsterImage.setPosition(
                enemy.x,
                enemy.y - enemyBounce
            );

            // 이동 방향에 따른 이미지 좌우 반전
            if (enemy.x < enemy.prevX) {
                enemy.monsterImage.setFlipX(false);
            } else if (enemy.x > enemy.prevX) {
                enemy.monsterImage.setFlipX(true);
            }

            enemy.prevX = enemy.x;
            enemy.prevY = enemy.y;
        }

        // 적 몬스터 체력바 위치 갱신
        updateEnemyHealthBarPosition(enemy);

        // 원거리형 몬스터 공격
        if (
            enemy.monsterType === 'ranged' &&
            distance <= ENEMY.RANGED_ATTACK_RANGE &&
            time - enemy.lastAttackTime >= ENEMY.ATTACK_COOLDOWN
        ) {
            enemy.lastAttackTime = time;

            const angle = Phaser.Math.Angle.Between(
                enemy.x,
                enemy.y,
                scene.player.x,
                scene.player.y
            );

            const bullet = scene.add.circle(
                enemy.x,
                enemy.y,
                6,
                0xfecaca
            );

            // 적군 마법탄 빨간색 발광 효과
            if (GRAPHICS.ENABLE_GLOW) {
                bullet.postFX.addGlow(0xff3333, 8, 0, false);
            }

            bullet.vx = Math.cos(angle);
            bullet.vy = Math.sin(angle);

            scene.enemyBullets.push(bullet);
        }
    }
}

// 적 몬스터 간격 유지
export function separateEnemies(scene) {
    separateEntities(
        scene.enemies,
        ENEMY.MIN_DISTANCE
    );
}

// 적 몬스터의 남은 체력에 따라 체력바 갱신
export function updateEnemyHealthBar(enemy) {
    if (!enemy.healthBar?.active) return;

    const hpRatio = Phaser.Math.Clamp(
        enemy.hp / enemy.maxHp,
        0,
        1
    );

    enemy.healthBar.setScale(hpRatio, 1);
}

// 적 몬스터 체력바 위치 갱신
function updateEnemyHealthBarPosition(enemy) {
    const width = GRAPHICS.ENEMY_HP_BAR_WIDTH;

    // 몬스터 이미지 위치를 기준으로 계산
    const target = enemy.monsterImage ?? enemy;

    const x = target.x - width / 2;
    const y = target.y - GRAPHICS.ENEMY_HP_BAR_OFFSET_Y;

    enemy.healthBarBg.setPosition(x - 1, y);
    enemy.healthBar.setPosition(x, y);
}