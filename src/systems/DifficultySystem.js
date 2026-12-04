
import { ENEMY, DIFFICULTY } from '../config/gameConstants.js';
import { spawnEnemy } from '../entities/Enemy.js';

// 난이도 시스템 초기화
export function initDifficulty(scene) {
    scene.difficultyLevel = 0;
    scene.enemySpawnInterval = ENEMY.SPAWN_INTERVAL;
    scene.enemySpawnElapsed = 0;
}

// 생존 시간에 따른 난이도 갱신
export function updateDifficulty(scene, dt) {
    // 게임 중단 상태에서는 난이도 갱신하지 않음
    if (scene.isGameOver || scene.isReplacingAlly) {
        return;
    }

    // 생존 시간에 따른 난이도 단계 계산
    const level = Math.floor(
        scene.survivalTime / DIFFICULTY.INCREASE_INTERVAL
    );

    // 현재 난이도에 따른 적 생성 주기 계산
    const spawnInterval = Math.max(
        DIFFICULTY.MIN_SPAWN_INTERVAL,
        ENEMY.SPAWN_INTERVAL -
            level * DIFFICULTY.SPAWN_INTERVAL_DECREASE
    );

    // 적 생성 주기가 변경되었을 때
    if (scene.enemySpawnInterval !== spawnInterval) {
        scene.enemySpawnInterval = spawnInterval;

        console.log(
            `난이도 상승! 적 생성 주기: ${spawnInterval / 1000}초`
        );
    }

    scene.difficultyLevel = level;

    // 적 생성 대기 시간 누적 (밀리초)
    scene.enemySpawnElapsed += dt * 1000;

    // 생성 주기에 도달하면 새로운 적 생성
    if (scene.enemySpawnElapsed >= scene.enemySpawnInterval) {
        scene.enemySpawnElapsed -= scene.enemySpawnInterval;

        spawnEnemy(scene);
    }
}
