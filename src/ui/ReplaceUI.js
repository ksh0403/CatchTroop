import Phaser from 'phaser';
import { spawnAlly } from '../entities/Ally.js';
import { GAME_EVENTS } from '../config/gameEvents.js';

import {
    destroyCaptureCandidate
} from '../systems/CaptureSystem.js';

// 아군 교체 UI 이벤트 등록
export function registerReplaceUIEvents(scene) {
    // 아군 교체 요청 이벤트 처리
    const onAllyReplaceRequested = () => {
        showReplaceUI(scene);
    };

    // 아군 교체 요청 이벤트 수신 등록
    scene.events.on(
        GAME_EVENTS.ALLY_REPLACE_REQUESTED,
        onAllyReplaceRequested
    );

    // Scene 종료 및 재시작 시 이벤트 등록 해제
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
        scene.events.off(
            GAME_EVENTS.ALLY_REPLACE_REQUESTED,
            onAllyReplaceRequested
        );
    });
}

export function showReplaceUI(scene) {
    // 교체 창 배경 이미지
    scene.replacePanel = scene.add.image(
        400,
        300,
        'replace_panel'
    )
        .setDisplaySize(740, 490)
        .setDepth(20);

    // 아군 선택 버튼을 저장할 배열
    scene.replaceButtons = [];

    // 새로 포획한 몬스터 정보
    const candidate = scene.selectedCaptureCandidate;

    const candidateType =
        candidate.monsterType === 'ranged'
            ? '원거리형'
            : '근접형';

    scene.captureInfoText = scene.add.text(
        165,
        290,
        `NEW CAPTURE\n${candidateType}`,
        {
            fontSize: '15px',
            color: '#713b9c',
            fontStyle: 'bold',
            align: 'center',
            lineSpacing: 8
        }
    ).setOrigin(0.5).setDepth(22);

    // 새로 포획한 몬스터의 미리보기
    const captureColor =
        candidate.monsterType === 'ranged'
            ? 0x60a5fa
            : 0x6ee7b7;

    scene.capturePreview = scene.add.circle(
        165,
        355,
        32,
        captureColor
    ).setDepth(22);

    // 새 포획 몬스터의 실제 이미지 표시
    const captureImageKey = candidate.monsterKey;

    scene.capturePreviewImage = scene.add.image(
        scene.capturePreview.x,
        scene.capturePreview.y,
        captureImageKey
    );

    scene.capturePreviewImage.setDisplaySize(100, 100);
    scene.capturePreviewImage.setDepth(101);

    // 몬스터 이미지 밝기 효과
    scene.captureFlashFX =
        scene.capturePreviewImage.postFX.addColorMatrix();

    // 새로 포획한 몬스터의 밝기 깜빡임 효과
    scene.captureFlashTween = scene.tweens.addCounter({
        from: 0,
        to: 1,
        duration: 100,
        ease: 'Sine.easeInOut',
        yoyo: true,
        repeat: -1,

        onUpdate: (tween) => {
            const value = tween.getValue();

            scene.capturePreviewImage.clearTint();
            scene.capturePreviewImage.setAlpha(1);

            scene.captureFlashFX.brightness(
                1 + value * 0.8
            );

            // NEW CAPTURE 글씨도 함께 반짝이게 표시
            const textColor = Phaser.Display.Color.Interpolate.ColorWithColor(
                Phaser.Display.Color.HexStringToColor('#713b9c'),
                Phaser.Display.Color.HexStringToColor('#b86be8'),
                100,
                value * 100
            );

            scene.captureInfoText.setColor(
                Phaser.Display.Color.RGBToString(
                    textColor.r,
                    textColor.g,
                    textColor.b
                )
            );
        }
    });

    // 기존 미리보기 원 숨기기
    scene.capturePreview.setAlpha(0);

    // 아군 10마리를 5개씩 2줄로 배치
    for (let i = 0; i < scene.allies.length; i++) {
        const col = i % 5;
        const row = Math.floor(i / 5);

        const x = 265 + col * 90;
        const y = 285 + row * 75;

        // 아군 선택 슬롯 배경 이미지
        const slotBg = scene.add.image(
            x,
            y,
            'monster_slot'
        )
            .setDisplaySize(100,88)
            .setOrigin(0.5)
            .setDepth(21);

        // 취소하거나 교체할 때 배경도 제거하도록 등록
        scene.replaceButtons.push(slotBg);

        const monsterLabel =
            scene.allies[i].monsterType === 'ranged'
                ? '원거리형'
                : '근접형';

        const button = scene.add.text(
            x,
            y,
            monsterLabel,
            {
                fontSize: '12px',
                color: '#4a2c18',
                fontStyle: 'bold',
                fixedWidth: 85,
                fixedHeight: 75,
                align: 'center',
                padding: { top: 53 },
            }
        )
            .setOrigin(0.5)
            .setDepth(22)
            .setInteractive({ useHandCursor: true });

        scene.replaceButtons.push(button);

        // 슬롯 밝기 효과 생성
        const slotFX = slotBg.postFX.addColorMatrix();

        // 마우스를 올리면 슬롯이 밝아짐
        button.on('pointerover', () => {
            slotFX.brightness(1.3);
        });

        // 마우스를 벗어나면 기존 밝기로 복구
        button.on('pointerout', () => {
            slotFX.reset();
        });

        button.on('pointerdown', () => {
            // 1. 교체할 아군 제거
            const oldAlly = scene.allies[i];

            // 교체되는 아군의 몬스터 이미지도 제거
            if (oldAlly.monsterImage) {
                oldAlly.monsterImage.destroy();
            }

            oldAlly.destroy();
            scene.allies.splice(i, 1);

            // 2. 새로 포획한 몬스터 정보 저장
            const candidate = scene.selectedCaptureCandidate;

            const x = candidate.x;
            const y = candidate.y;
            const monsterType = candidate.monsterType;
            const monsterKey = candidate.monsterKey;

            // 3. 포획 후보 제거
            destroyCaptureCandidate(scene, candidate);

            scene.captureCandidates = scene.captureCandidates.filter(
                item => item !== candidate
            );

            // 4. 새 아군 합류
            spawnAlly(scene, x, y, monsterType, monsterKey);

            // 새 아군을 원래 선택한 칸으로 이동
            const newAlly = scene.allies.pop();
            scene.allies.splice(i, 0, newAlly);

            // 5. 교체 창 닫기 및 교체 모드 종료
            closeReplaceUI(scene);

            console.log('아군 교체 완료!');
        });

        // 선택 칸에 현재 아군의 모습 표시
        const ally = scene.allies[i];
        const previewImageKey = ally.monsterKey;

        const preview = scene.add.image(
            x,
            y,
            previewImageKey
        );

        preview.setDisplaySize(50, 50);
        preview.setDepth(23);

        // 나중에 창을 닫을 때 함께 제거하기
        scene.replaceButtons.push(preview);
    }

    // 교체 취소 버튼 이미지
    scene.cancelButton = scene.add.image(
        400,
        435,
        'dont_replace_button'
    )
        .setDisplaySize(260, 85)
        .setOrigin(0.5)
        .setDepth(23)
        .setInteractive({ useHandCursor: true });

    // 마우스를 올리면 버튼 크기 확대
    scene.cancelButton.on('pointerover', () => {
        scene.cancelButton.setDisplaySize(273, 89);
    });

    // 마우스를 벗어나면 기존 크기로 복구
    scene.cancelButton.on('pointerout', () => {
        scene.cancelButton.setDisplaySize(260, 85);
    });

    // Don't Replace 버튼을 클릭하면 교체 창 닫기
    scene.cancelButton.on('pointerdown', () => {
        // 포획 후보 제거
        const candidate = scene.selectedCaptureCandidate;

        destroyCaptureCandidate(scene, candidate);

        scene.captureCandidates = scene.captureCandidates.filter(
            item => item !== candidate
        );

        // 교체 창 닫기 + 타이머 재개
        closeReplaceUI(scene);

        console.log('아군 교체 취소!');
    });
}

export function closeReplaceUI(scene) {
    scene.replacePanel.destroy();
    scene.captureInfoText.destroy();
    scene.capturePreview.destroy();

    // NEW CAPTURE 깜빡임 효과 종료
    if (scene.captureFlashTween) {
        scene.captureFlashTween.remove();
        scene.captureFlashTween = null;
    }

    scene.capturePreviewImage.destroy();
    scene.cancelButton.destroy();

    scene.replaceButtons.forEach(item => item.destroy());
    scene.replaceButtons = [];

    scene.selectedCaptureCandidate = null;
    scene.isReplacingAlly = false;
    scene.time.paused = false; // 게임 타이머 다시 시작
}
