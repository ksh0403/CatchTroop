import { GAME } from '../config/gameConstants.js';
import { formatSurvivalTime } from '../systems/SurvivalSystem.js';

export function showGameOverUI(scene) {
    const centerX = GAME.WIDTH / 2;
    const centerY = GAME.HEIGHT / 2;

    // 배경 어둡게 처리
    scene.add.rectangle(
        centerX,
        centerY,
        GAME.WIDTH,
        GAME.HEIGHT,
        0x000000,
        0.55
    )
        .setScrollFactor(0)
        .setDepth(30);

    // 게임 오버 패널 이미지
    scene.add.image(
        centerX,
        centerY,
        'game_over_panel'
    )
        .setDisplaySize(680, 453)
        .setScrollFactor(0)
        .setDepth(31);

    // 기록 텍스트 스타일
    const recordStyle = {
        fontSize: '22px',
        color: '#ffffff',
        fontStyle: 'bold'
    };

    // 실제 생존 시간
    scene.add.text(
        centerX + 175,
        centerY - 26,
        formatSurvivalTime(scene.survivalTime),
        recordStyle
    )
        .setOrigin(1, 0.5)
        .setScrollFactor(0)
        .setDepth(32);

    // 실제 몬스터 처치 수
    scene.add.text(
        centerX + 175,
        centerY + 16,
        String(scene.killCount),
        recordStyle
    )
        .setOrigin(1, 0.5)
        .setScrollFactor(0)
        .setDepth(32);

    // 최종 점수
    scene.add.text(
        centerX,
        centerY + 100,
        scene.score.toLocaleString('en-US'),
        {
            fontSize: '48px',
            color: '#ffd54a',
            fontStyle: 'bold',
            stroke: '#35132e',
            strokeThickness: 5
        }
    )
        .setOrigin(0.5)
        .setScrollFactor(0)
        .setDepth(32);
}