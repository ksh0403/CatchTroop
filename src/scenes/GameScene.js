import Phaser from 'phaser';
import { createHealthUI } from '../ui/HealthUI.js';
import { createTroopUI } from '../ui/TroopUI.js';
import {
    registerReplaceUIEvents,
    skipReplaceUI
} from '../ui/ReplaceUI.js';
import { assetPath } from '../utils/assetPath.js';

import {
    GAME,
    BACKGROUND_TILE,
    WORLD,
    ALLY
} from '../config/gameConstants.js';

import {
    MELEE_MONSTERS,
    RANGED_MONSTERS
} from '../data/monsterData.js';

import {
    createPlayer,
    updatePlayer,
    updatePlayerAttack
} from '../entities/Player.js';

import {
    spawnEnemy,
    updateEnemies,
    separateEnemies
} from '../entities/Enemy.js';

import {
    spawnAlly,
    updateAllies,
    separateAllies,
    updateAllyAnimations
} from '../entities/Ally.js';

import {
    checkPlayerCollision,
    updateEnemyBullets,
    updateBullets
} from '../systems/CombatSystem.js';

import {
    updateCaptureCandidates,
    registerCaptureEvents
} from '../systems/CaptureSystem.js';

import {
    initSurvivalTime,
    updateSurvivalTime
} from '../systems/SurvivalSystem.js';

import {
    initDifficulty,
    updateDifficulty
} from '../systems/DifficultySystem.js';

import {
    createSurvivalUI,
    updateSurvivalUI
} from '../ui/SurvivalUI.js';

import {
    initScore,
    registerScoreEvents,
    updateScore
} from '../systems/ScoreSystem.js';

import {
    createScoreUI,
    updateScoreUI
} from '../ui/ScoreUI.js';

import {
    createDebugUI,
    updateDebugUI
} from '../ui/DebugUI.js';

export default class GameScene extends Phaser.Scene {
    constructor() {
        super('GameScene');
    }

    // 게임 이미지 리소스 불러오기
    preload() {
        // 게임 필드 배경 이미지
        this.load.image(
            'field_background',
            assetPath('backgrounds/field_background.png')
        );

        // 체력 하트 이미지 불러오기
        this.load.image(
            'heart',
            assetPath('ui/heart.png')
        );

        // 아군 교체창 이미지 불러오기
        this.load.image(
            'replace_panel',
            assetPath('ui/replace_panel.png')
        );

        // 아군 선택 슬롯 이미지 불러오기
        this.load.image(
            'monster_slot',
            assetPath('ui/monster_slot.png')
        );

        // 플레이어 이미지 불러오기
        this.load.image(
            'player',
            assetPath('player/player.png')
        );

        // 근접형 몬스터 10종 불러오기
        for (const monster of MELEE_MONSTERS) {
            this.load.image(
                monster,
                assetPath(`monsters/melee/${monster}.png`)
            );
        }

        // 원거리형 몬스터 10종 불러오기
        for (const monster of RANGED_MONSTERS) {
            this.load.image(
                monster,
                assetPath(`monsters/ranged/${monster}.png`)
            );
        }

        this.load.image('melee_icon', assetPath('ui/melee_icon.png'));
        this.load.image('ranged_icon', assetPath('ui/ranged_icon.png'));

        this.load.image(
            'game_over_panel',
            assetPath('ui/game_over_panel.png')
        );
    }

    create() {
        // 게임 화면이 서서히 밝아지는 효과
        this.cameras.main.fadeIn(600, 0, 0, 0);

        // 게임 필드 배경 반복 배치
        const { WIDTH: tileWidth, HEIGHT: tileHeight } = BACKGROUND_TILE;
        for (let y = 0; y < WORLD.HEIGHT; y += tileHeight) {
            for (let x = 0; x < WORLD.WIDTH; x += tileWidth) {
                this.add.image(
                    x + tileWidth / 2,
                    y + tileHeight / 2,
                    'field_background'
                )
                    .setDisplaySize(tileWidth, tileHeight)
                    .setDepth(-100);
            }
        }

        // 배경
        this.cameras.main.setBackgroundColor('#294b3a');

        // 플레이어 생성
        createPlayer(this);

        // 카메라 이동 범위 설정
        this.cameras.main.setBounds(
            0,
            0,
            WORLD.WIDTH,
            WORLD.HEIGHT
        );

        // 카메라가 플레이어를 따라가도록 설정
        this.cameras.main.startFollow(this.player);

        // 카메라 초기 위치 설정
        this.cameras.main.centerOn(
            this.player.x,
            this.player.y
        );

        // 키보드 입력
        this.cursors = this.input.keyboard.createCursorKeys();
        this.restartKey = this.input.keyboard.addKey(
            Phaser.Input.Keyboard.KeyCodes.R
        );

        // 개발용 테스트 키: T
        this.testKey = this.input.keyboard.addKey(
            Phaser.Input.Keyboard.KeyCodes.T
        );

        this.wasd = this.input.keyboard.addKeys({
            up: Phaser.Input.Keyboard.KeyCodes.W,
            down: Phaser.Input.Keyboard.KeyCodes.S,
            left: Phaser.Input.Keyboard.KeyCodes.A,
            right: Phaser.Input.Keyboard.KeyCodes.D,
        });

        // 마법탄
        this.bullets = [];
        this.lastAttackTime = 0;

        // 적이 발사하는 투사체
        this.enemyBullets = [];

        // 아군
        this.allies = [];

        // 아군 교체 창이 열려 있는지 확인
        this.isReplacingAlly = false;

        // 포획 후보
        this.captureCandidates = [];

        // 포획 시스템 이벤트 등록
        registerCaptureEvents(this);

        // 아군 교체 UI 이벤트 등록
        registerReplaceUIEvents(this);

        // 점수 시스템 초기화
        initScore(this);

        // 점수 시스템 이벤트 등록
        registerScoreEvents(this);

        // 적
        this.enemy = null;
        this.enemies = [];
        // 첫 렌더링 전에도 카메라 추적과 경계가 반영된 worldView를 사용한다.
        this.cameras.main.preRender();
        spawnEnemy(this);

        // 아군 수 표시 UI 생성
        createTroopUI(this);

        // 플레이어 체력 UI 생성
        createHealthUI(this);

        // 생존 시간 초기화
        initSurvivalTime(this);

        // 난이도 시스템 초기화
        initDifficulty(this);

        // 생존 시간 UI 생성
        createSurvivalUI(this);

        // 점수 UI 생성
        createScoreUI(this);

        // 개발용 성능 측정 UI 생성
        createDebugUI(this);

        this.add.text(GAME.WIDTH / 2, GAME.HEIGHT - 50, 'Move: WASD / Arrow Keys', {
            fontSize: '18px',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 3,
        })
            .setOrigin(0.5)
            .setScrollFactor(0)
            .setDepth(10);
    }

    update(time, delta) {
        // 개발용 성능 측정 UI 갱신
        updateDebugUI(this, time);
    
        // 스페이스바를 한 번 눌렀는지 확인
        const skipPressed = Phaser.Input.Keyboard.JustDown(
            this.cursors.space
        );
    
        // 아군 교체 창이 열려 있으면 게임 진행 중단
        if (this.isReplacingAlly) {
            // 스페이스바를 누르면 교체 취소
            if (skipPressed) {
                skipReplaceUI(this);
            }
    
            return;
        }

        // 게임 오버 및 재시작
        if (this.isGameOver) {
            // R 키를 누르면 게임 처음부터 다시 시작
            if (Phaser.Input.Keyboard.JustDown(this.restartKey)) {
                this.time.paused = false;
                this.scene.restart();
            }

            return;
        }

        const dt = delta / 1000;

        // 개발용 테스트
        this.handleDebugInput();

        // 포획 후보 영입
        updateCaptureCandidates(this);

        // 아군 교체 창이 열리면 게임 진행 중단
        if (this.isReplacingAlly) {
            return;
        }

        // 생존 시간 갱신
        updateSurvivalTime(this, dt);

        // 생존 시간에 따른 난이도 갱신
        updateDifficulty(this, dt);

        // 생존 시간 UI 갱신
        updateSurvivalUI(this);

        // 현재 생존 점수 반영
        updateScore(this);
        updateScoreUI(this);

        // 플레이어 이동
        updatePlayer(this, time, dt);
        this.debugHitRanges.setPosition(this.player.x, this.player.y);

        // 적 몬스터 추적 및 공격
        updateEnemies(this, time, dt);

        // 적 몬스터 간격 유지
        separateEnemies(this);

        // 플레이어 충돌 확인
        checkPlayerCollision(this, time);

        if (this.isGameOver) {
            return;
        }

        // 적 마법탄 처리
        updateEnemyBullets(this, time, dt);

        if (this.isGameOver) {
            return;
        }

        // 플레이어 자동 공격
        updatePlayerAttack(this, time);

        // 플레이어 및 아군 마법탄 처리
        updateBullets(this, dt);

        // 아군 이동 및 공격
        updateAllies(this, time, dt);

        // 아군 간격 유지
        separateAllies(this);

        // 아군 이동 애니메이션
        updateAllyAnimations(this, time);

        // 점수 계산
        updateScore(this);

        // 점수 UI 갱신
        updateScoreUI(this);
    }

    // 개발용 테스트: T 키를 누르면 아군 10마리 채우기
    handleDebugInput() {
        if (Phaser.Input.Keyboard.JustDown(this.testKey)) {
            while (this.allies.length < ALLY.MAX_COUNT) {
                const monsterType = Math.random() < 0.5
                    ? 'melee'
                    : 'ranged';

                spawnAlly(
                    this,
                    this.player.x,
                    this.player.y,
                    monsterType
                );
            }

            console.log(
                `테스트용 아군 ${ALLY.MAX_COUNT}마리 생성 완료!`
            );
        }
    }
}
