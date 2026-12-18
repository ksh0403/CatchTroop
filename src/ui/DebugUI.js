
import Phaser from 'phaser';
import { GAME, COMBAT } from '../config/gameConstants.js';

// 개발용 성능 측정 UI 생성 및 초기화
export function createDebugUI(scene) {
    scene.debugVisible = true;
    scene.lastDebugUpdate = -Infinity;

    // 이미지의 상하 이동과 무관한 전투 좌표에서 상대 중심까지의 거리를 표시한다.
    scene.debugHitRanges = scene.add.graphics()
        .setDepth(9)
        .setPosition(scene.player.x, scene.player.y)
        .lineStyle(1.5, 0xffa640, 0.95)
        .strokeCircle(0, 0, COMBAT.CONTACT_HIT_RANGE)
        .lineStyle(1.5, 0x42eaff, 0.95)
        .strokeCircle(0, 0, COMBAT.ENEMY_BULLET_HIT_RANGE)
        .fillStyle(0xffffff)
        .fillCircle(0, 0, 2);

    // 콘솔 기록 관련 초기 설정
    scene.nextDebugLogTime = 10;
    scene.debugMinFps = Infinity;
    scene.debugFinalLogged = false;

    // F2 키 등록
    scene.debugKey = scene.input.keyboard.addKey(
        Phaser.Input.Keyboard.KeyCodes.F2
    );

    // 성능 측정 텍스트 생성
    scene.debugText = scene.add.text(
        10,
        GAME.HEIGHT - 10,
        'DEBUG MODE [F2]',
        {
            fontSize: '13px',
            fontFamily: 'monospace',
            color: '#86efac',
            backgroundColor: '#000000',
            padding: {
                x: 8,
                y: 6
            },
            lineSpacing: 3
        }
    )
        .setOrigin(0, 1)
        .setScrollFactor(0)
        .setDepth(15)
        .setAlpha(0.85);

    console.log('===== 성능 측정 시작 =====');
}

// 개발용 성능 측정 갱신
export function updateDebugUI(scene, time) {
    // F2 키로 UI 표시 및 숨기기
    if (Phaser.Input.Keyboard.JustDown(scene.debugKey)) {
        scene.debugVisible = !scene.debugVisible;
        scene.debugHitRanges.setVisible(scene.debugVisible);

        scene.debugText.setVisible(
            scene.debugVisible
        );

        scene.lastDebugUpdate = -Infinity;
    }

    // 현재 FPS
    const fps = Math.round(
        scene.game.loop.actualFps
    );

    // 게임 종료 시 최종 결과를 한 번만 기록
    if (scene.isGameOver) {
        if (!scene.debugFinalLogged) {
            refreshDebugText(scene, fps);
            logPerformance(scene, fps, 'GAME OVER');

            scene.debugFinalLogged = true;

            console.log('===== 성능 측정 종료 =====');
        }

        return;
    }

    // 아군 교체 중에는 성능 측정 중단
    if (scene.isReplacingAlly) return;

    // 측정 구간의 최저 FPS 기록
    if (fps > 0) {
        scene.debugMinFps = Math.min(
            scene.debugMinFps,
            fps
        );
    }

    // 0.5초마다 화면 UI 갱신
    if (
        scene.debugVisible &&
        time - scene.lastDebugUpdate >= 500
    ) {
        scene.lastDebugUpdate = time;

        refreshDebugText(scene, fps);
    }

    // 생존 시간 기준 10초마다 콘솔 기록
    if (
        scene.survivalTime >= scene.nextDebugLogTime
    ) {
        logPerformance(scene, fps);

        scene.nextDebugLogTime += 10;

        // 다음 측정 구간 초기화
        scene.debugMinFps = Infinity;
    }
}

// 화면 성능 측정 텍스트 갱신
function refreshDebugText(scene, fps) {
    const minFps = Number.isFinite(scene.debugMinFps)
        ? scene.debugMinFps
        : fps;

    scene.debugText.setText([
        'DEBUG MODE [F2]',
        `Orange: enemy <= ${COMBAT.CONTACT_HIT_RANGE}px`,
        `Cyan: bullet <= ${COMBAT.ENEMY_BULLET_HIT_RANGE}px`,
        `FPS: ${fps}`,
        `Min FPS: ${minFps}`,
        `Enemies: ${scene.enemies.length}`,
        `Allies: ${scene.allies.length}`,
        `Friendly Bullets: ${scene.bullets.length}`,
        `Enemy Bullets: ${scene.enemyBullets.length}`,
        `Capture Candidates: ${scene.captureCandidates.length}`
    ]);
}

// 성능 측정 결과 콘솔 출력
function logPerformance(scene, fps, label = 'DEBUG') {
    const seconds = Math.floor(
        scene.survivalTime
    );

    const minutes = String(
        Math.floor(seconds / 60)
    ).padStart(2, '0');

    const remainingSeconds = String(
        seconds % 60
    ).padStart(2, '0');

    const minFps = Number.isFinite(scene.debugMinFps)
        ? scene.debugMinFps
        : fps;

    console.log(
        `[${label} ${minutes}:${remainingSeconds}]` +
        ` FPS: ${fps}` +
        ` | Min FPS: ${minFps}` +
        ` | Enemies: ${scene.enemies.length}` +
        ` | Allies: ${scene.allies.length}` +
        ` | Friendly Bullets: ${scene.bullets.length}` +
        ` | Enemy Bullets: ${scene.enemyBullets.length}` +
        ` | Capture: ${scene.captureCandidates.length}`
    );
}
