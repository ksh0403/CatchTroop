import Phaser from 'phaser';
import { GAME } from '../config/gameConstants.js';
import { spawnAlly } from '../entities/Ally.js';
import { GAME_EVENTS } from '../config/gameEvents.js';
import { MONSTER_NAMES } from '../data/monsterData.js';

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
    const centerX = GAME.WIDTH / 2;
    const centerY = GAME.HEIGHT / 2;

    // 교체 창 배경 이미지
    scene.replacePanel = scene.add.image(
        centerX,
        centerY,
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

    // 새로 포획한 몬스터의 한글 이름
    const candidateName =
        MONSTER_NAMES[candidate.monsterKey] ?? candidate.monsterKey;

    // NEW CAPTURE 제목
    scene.captureInfoText = scene.add.text(
        centerX - 235,
        centerY - 25,
        'NEW CAPTURE',
        {
            fontSize: '15px',
            fontFamily: 'Arial, sans-serif',
            color: '#713b9c',
            fontStyle: 'bold',
            resolution: 2
        }
    ).setOrigin(0.5).setDepth(22);

    // 신규 몬스터 한글 이름
    const captureNameText = scene.add.text(
        centerX - 235,
        centerY,
        candidateName,
        {
            fontSize: '20px',
            fontFamily: 'Arial, sans-serif',
            color: '#713b9c',
            fontStyle: 'bold',
            resolution: 2
        }
    ).setOrigin(0.5).setDepth(22);

    // 교체 창을 닫을 때 함께 제거
    scene.replaceButtons.push(captureNameText);

    // 새로 포획한 몬스터의 공격 유형 표시
    const captureTypeText = scene.add.text(
        centerX - 226,
        centerY + 102,
        candidateType,
        {
            fontSize: '15px',
            fontFamily: 'Arial, sans-serif',
            color: '#713b9c',
            fontStyle: 'bold',
            resolution: 2
        }
    ).setOrigin(0.5).setDepth(22);

    // 교체 창을 닫을 때 함께 제거
    scene.replaceButtons.push(captureTypeText);

    // 신규 포획 몬스터의 공격 유형 아이콘
    const captureTypeIconKey =
        candidate.monsterType === 'ranged'
            ? 'ranged_icon'
            : 'melee_icon';

    const captureTypeIcon = scene.add.image(
        captureTypeText.x - captureTypeText.width / 2 - 11,
        captureTypeText.y,
        captureTypeIconKey
    )
        .setDisplaySize(18, 18)
        .setTint(0x713b9c)
        .setDepth(24);

    // 아이콘 원본 비율 유지
    captureTypeIcon.setScale(
        15 / Math.max(captureTypeIcon.width, captureTypeIcon.height)
    );

    // 교체 창을 닫을 때 아이콘도 함께 제거
    scene.replaceButtons.push(captureTypeIcon);

    // 새로 포획한 몬스터의 미리보기
    const captureColor =
        candidate.monsterType === 'ranged'
            ? 0x60a5fa
            : 0x6ee7b7;

    scene.capturePreview = scene.add.circle(
        centerX - 235,
        centerY + 52,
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

            // 반짝임에 사용할 공통 색상
            const flashColor = Phaser.Display.Color.RGBToString(
                textColor.r,
                textColor.g,
                textColor.b
            );

            // NEW CAPTURE 제목 반짝임
            scene.captureInfoText.setColor(flashColor);

            // 신규 몬스터 이름 반짝임
            captureNameText.setColor(flashColor);

            // 공격 유형 텍스트 반짝임
            captureTypeText.setColor(flashColor);

            // 공격 유형 아이콘 반짝임
            captureTypeIcon.setTint(
                Phaser.Display.Color.GetColor(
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

        const x = centerX - 135 + col * 90;
        const y = centerY - 15 + row * 75;

        // 아군 선택 슬롯 배경 이미지
        const slotBg = scene.add.image(
            x,
            y,
            'monster_slot'
        )
            .setDisplaySize(100, 88)
            .setOrigin(0.5)
            .setDepth(21);

        // 취소하거나 교체할 때 배경도 제거하도록 등록
        scene.replaceButtons.push(slotBg);

        const monsterLabel =
            scene.allies[i].monsterType === 'ranged'
                ? '원거리형'
                : '근접형';

        // 아군 슬롯 클릭 영역
        const button = scene.add.zone(
            x,
            y,
            85,
            75
        )
            .setDepth(22)
            .setInteractive({ useHandCursor: true });

        scene.replaceButtons.push(button);

        // 공격 유형 텍스트
        const typeText = scene.add.text(
            x,
            y + 21,
            monsterLabel,
            {
                fontSize: '11px',
                fontFamily: 'Arial, sans-serif',
                color: '#4a2c18',
                fontStyle: 'bold',
                resolution: 2
            }
        )
            .setOrigin(0.5)
            .setDepth(24);

        // 공격 유형 아이콘
        const typeIconKey =
            scene.allies[i].monsterType === 'ranged'
                ? 'ranged_icon'
                : 'melee_icon';

        const iconSize = 10;
        const iconGap = 1;

        const typeIcon = scene.add.image(
            x,
            y + (typeIconKey === 'melee_icon' ? 22 : 20),
            typeIconKey
        )
            .setTint(0x4a2c18)
            .setDepth(24);

        // 아이콘 원본 비율 유지
        typeIcon.setScale(
            iconSize / Math.max(typeIcon.width, typeIcon.height)
        );

        // 실제 표시 너비 계산
        const iconWidth = typeIcon.displayWidth;
        const textWidth = typeText.width;

        // 아이콘과 텍스트 전체 가운데 정렬
        const totalWidth = iconWidth + iconGap + textWidth;
        const startX = x - totalWidth / 2;

        typeIcon.setX(startX + iconWidth / 2);

        typeText.setX(
            startX + iconWidth + iconGap + textWidth / 2
        );

        // 교체 창을 닫을 때 함께 제거
        scene.replaceButtons.push(typeText);
        scene.replaceButtons.push(typeIcon);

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

        // 아군 몬스터의 한글 이름
        const monsterName =
            MONSTER_NAMES[ally.monsterKey] ?? ally.monsterKey;

        // 몬스터 이미지 위에 이름 표시
        const nameText = scene.add.text(
            x,
            y - 17,
            monsterName,
            {
                fontSize: '12px',
                fontFamily: 'Arial, sans-serif',
                color: '#4a2c18',
                fontStyle: 'bold',
                resolution: 2
            }
        )
            .setOrigin(0.5)
            .setDepth(24);

        // 교체 창을 닫을 때 이름도 함께 제거
        scene.replaceButtons.push(nameText);
    }


    // ─────────────────────
    // 교체 취소 단축키 안내
    // ─────────────────────

    const skipCenterX = centerX;
    const skipCenterY = centerY + 135;

    // 안내 문구 공통 스타일
    const skipTextStyle = {
        fontSize: '18px',
        fontFamily: 'Georgia, serif',
        color: '#713b9c',
        fontStyle: 'bold',
        resolution: 2
    };

    // Press 텍스트
    const pressText = scene.add.text(
        0,
        skipCenterY,
        'Press',
        skipTextStyle
    ).setOrigin(0.5).setDepth(24);

    // SPACE 텍스트
    const spaceText = scene.add.text(
        0,
        skipCenterY,
        'SPACE',
        skipTextStyle
    ).setOrigin(0.5).setDepth(24);

    // to Skip 텍스트
    const toSkipText = scene.add.text(
        0,
        skipCenterY,
        'to Skip',
        skipTextStyle
    ).setOrigin(0.5).setDepth(24);

    // SPACE 키 테두리 크기
    const keyWidth = spaceText.width + 60;
    const keyHeight = 28;
    const textGap = 8;

    // 전체 안내 문구 너비 계산
    const totalSkipWidth =
        pressText.width +
        keyWidth +
        toSkipText.width +
        textGap * 2;

    // 전체 안내 문구 가운데 정렬
    const skipStartX = skipCenterX - totalSkipWidth / 2;

    pressText.setX(
        skipStartX + pressText.width / 2
    );

    spaceText.setX(
        skipStartX +
        pressText.width +
        textGap +
        keyWidth / 2
    );

    toSkipText.setX(
        skipStartX +
        pressText.width +
        textGap +
        keyWidth +
        textGap +
        toSkipText.width / 2
    );

    // SPACE 키보드 디자인
    const spaceBorder = scene.add.graphics();

    const keyX = spaceText.x - keyWidth / 2;
    const keyY = skipCenterY - keyHeight / 2;
    const keyRadius = 5;
    const keyThickness = 4;

    // 키보드 아래쪽 두께
    spaceBorder.fillStyle(0x713b9c, 1);

    spaceBorder.fillRoundedRect(
        keyX,
        keyY + keyThickness,
        keyWidth,
        keyHeight,
        keyRadius
    );

    // 키보드 윗면 배경
    spaceBorder.fillStyle(0xfff0d6, 1);

    spaceBorder.fillRoundedRect(
        keyX,
        keyY,
        keyWidth,
        keyHeight,
        keyRadius
    );

    // 키보드 윗면 테두리
    spaceBorder.lineStyle(2, 0x713b9c, 1);

    spaceBorder.strokeRoundedRect(
        keyX,
        keyY,
        keyWidth,
        keyHeight,
        keyRadius
    );

    spaceBorder.setDepth(23);

    // 교체 창을 닫을 때 함께 제거
    scene.replaceButtons.push(
        pressText,
        spaceText,
        toSkipText,
        spaceBorder
    );

    // 아군 교체창을 카메라 이동과 관계없이 화면에 고정
    scene.replacePanel.setScrollFactor(0);
    scene.captureInfoText.setScrollFactor(0);
    scene.capturePreview.setScrollFactor(0);
    scene.capturePreviewImage.setScrollFactor(0);

    // 아군 슬롯, 몬스터 이미지, 이름, 아이콘, 클릭 영역 고정
    scene.replaceButtons.forEach(item => {
        item.setScrollFactor(0);
    });
}

// 아군 교체 취소
export function skipReplaceUI(scene) {
    // 교체 모드가 아니면 실행하지 않음
    if (!scene.isReplacingAlly) return;

    // 포획 후보 확인
    const candidate = scene.selectedCaptureCandidate;

    if (!candidate) return;

    // 포획 후보 제거
    destroyCaptureCandidate(scene, candidate);

    scene.captureCandidates = scene.captureCandidates.filter(
        item => item !== candidate
    );

    // 교체 창 닫기 및 게임 재개
    closeReplaceUI(scene);

    console.log('아군 교체 취소!');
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

    scene.replaceButtons.forEach(item => item.destroy());
    scene.replaceButtons = [];

    scene.selectedCaptureCandidate = null;
    scene.isReplacingAlly = false;
    scene.time.paused = false; // 게임 타이머 다시 시작
}
