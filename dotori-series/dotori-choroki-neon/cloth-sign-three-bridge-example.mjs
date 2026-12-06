/**
 * 기존 도토리마을 3D RPG 호스트(Three.js) 연결 예제
 * - 이 파일은 기존 3D 호스트에 최소 변경으로 꽃비 한 편을 붙이는 참고 코드다.
 * - 실제 로컬 3D 도토리마을 원본에 적용할 때 호스트의 보행 루프, 처마 메시, 카메라 정지 훅만 연결한다.
 * - 원본 cloth-sign.html과 기존 학생 저장키는 건드리지 않는다.
 */

import {
  createKkotbiVillageAdapter,
  applySignToThreeMesh,
  KKOTBI_MATH_SPEC
} from './cloth-sign-village-host.mjs';

/**
 * @param {object} params
 * @param {object} params.THREE - 호스트가 사용 중인 Three.js 네임스페이스
 * @param {object} params.eavesSignMesh - 꽃비 가게 처마의 PlaneGeometry 메시 (기본 1x1 권장)
 * @param {object} params.kkotbiPosition - { x, z } 꽃비 NPC 좌표
 * @param {object} params.workbenchPosition - { x, z } 꽃비 가게 작업대 좌표
 * @param {function} params.setWorldPaused - 작업 창 열릴 때 3D 보행/카메라 일시정지 함수
 * @param {function} params.onHostEvent - 호스트 HUD/로그 콜백 (start / cancel / complete / restore)
 */
export function attachKkotbiToDotori3DHost({
  THREE,
  eavesSignMesh,
  kkotbiPosition = { x: 8, z: -4 },
  workbenchPosition = { x: 10, z: -4 },
  missionUrl = './cloth-sign.html',
  setWorldPaused = () => {},
  onHostEvent = () => {}
}) {
  // 초기 상태: 완료 전에는 처마 간판을 숨김
  if (eavesSignMesh) {
    eavesSignMesh.visible = false;
  }

  const adapter = createKkotbiVillageAdapter({
    missionUrl,
    onPauseWorld: (paused) => {
      setWorldPaused(Boolean(paused));
    },
    onRequestHeard: (info) => {
      onHostEvent({ event: 'request', info });
    },
    onStart: (payload) => {
      onHostEvent(payload);
    },
    onCancel: (payload) => {
      onHostEvent(payload);
    },
    onComplete: (payload) => {
      onHostEvent(payload);
    },
    onRestore: (record) => {
      onHostEvent({ event: 'restore', record });
    },
    onSignChange: (signData) => {
      if (!eavesSignMesh) return;
      if (!signData) {
        eavesSignMesh.visible = false;
        return;
      }
      // 1.2 m : 0.8 m (3:2) 비율과 선택한 색·테두리·도장·가게 이름을 처마 메시에 반영
      applySignToThreeMesh({
        THREE,
        mesh: eavesSignMesh,
        signData,
        worldWidth: KKOTBI_MATH_SPEC.widthM // 1.2 m 기준 (높이 자동 0.8 m)
      });
    }
  });

  // 재접속 시 저장된 간판이 있으면 즉시 처마에 복원
  adapter.restore();

  /**
   * 3D 호스트의 프레임 루프에서 플레이어 좌표를 넘겨 도착 여부를 판정한다.
   * 도착 시 자동 팝업하지 않고, 호스트가 버튼 표시 여부를 판단할 상태만 반환한다.
   */
  function getNearbyAction(playerPos, radius = 2.4) {
    if (!playerPos) return null;
    const distNpc = Math.hypot(playerPos.x - kkotbiPosition.x, playerPos.z - kkotbiPosition.z);
    const distWb = Math.hypot(playerPos.x - workbenchPosition.x, playerPos.z - workbenchPosition.z);
    const state = adapter.getState();

    if (distNpc <= radius) {
      return {
        target: 'kkotbi',
        label: state.requestHeard ? '꽃비에게 다시 인사하기' : '꽃비의 부탁 듣기',
        trigger: () => adapter.hearRequest()
      };
    }
    if (distWb <= radius && state.requestHeard) {
      return {
        target: 'workbench',
        label: state.signInstalled ? '천 간판 다시 꾸미기' : '가게 작업 창 열기',
        trigger: () => adapter.openWorkbench()
      };
    }
    return null;
  }

  return {
    adapter,
    getNearbyAction,
    openWorkbench: () => adapter.openWorkbench(),
    cancelWorkbench: () => adapter.cancelWorkbench(),
    dispose: () => adapter.destroy()
  };
}
