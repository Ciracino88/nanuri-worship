import { loadYouTubeApi, type YTPlayer } from "./youtube";
import { usePlayerStore, type Track } from "../store/playerStore";

// 유튜브 플레이어 컨트롤러. React 바깥에 하나만 둔다 — 탭을 옮겨도 재생이 안 끊겨야 하고,
// 플레이어 DOM 은 React 가 아니라 유튜브가 만들기 때문이다.
let player: YTPlayer | null = null;
let ready = false;
let pendingVideoId: string | null = null;
let creating: Promise<void> | null = null;
let host: HTMLElement | null = null;
let wantPreload = false;
let timer: ReturnType<typeof setInterval> | null = null;

const store = () => usePlayerStore.getState();

function startPolling() {
  if (timer) return;
  timer = setInterval(() => {
    if (!player || !ready) return;
    store().set({ position: player.getCurrentTime(), duration: player.getDuration() });
  }, 500);
}
function stopPolling() {
  if (timer) clearInterval(timer);
  timer = null;
}

function loadCurrent() {
  const { queue, index } = store();
  const track = queue[index];
  if (!track) return;
  if (player && ready) {
    player.loadVideoById(track.videoId);
  } else {
    pendingVideoId = track.videoId;
  }
}

function createPlayer(el: HTMLElement): Promise<void> {
  if (player || creating) return creating ?? Promise.resolve();
  creating = loadYouTubeApi().then((YT) => {
    const inner = document.createElement("div");
    el.appendChild(inner);
    player = new YT.Player(inner, {
      width: "100%",
      height: "100%",
      playerVars: { playsinline: 1, rel: 0, modestbranding: 1 },
      events: {
        onReady: () => {
          ready = true;
          if (pendingVideoId) {
            player?.loadVideoById(pendingVideoId);
            pendingVideoId = null;
          }
        },
        onStateChange: (e) => {
          if (e.data === YT.PlayerState.PLAYING) {
            store().set({ playing: true });
            startPolling();
          } else if (e.data === YT.PlayerState.PAUSED) {
            store().set({ playing: false });
          } else if (e.data === YT.PlayerState.ENDED) {
            stopPolling();
            playerController.next(true);
          }
        },
        // 재생할 수 없는 영상(삭제·비공개)은 다음 곡으로 넘어간다.
        onError: () => playerController.next(true),
      },
    });
  });
  return creating;
}

export const playerController = {
  /** PlayerHost 가 마운트될 때 영상이 들어갈 요소를 등록한다. */
  registerHost(el: HTMLElement | null) {
    host = el;
    if (el && wantPreload) void createPlayer(el);
  },

  /** 회고 탭이 열릴 때 부른다. 플레이어를 미리 만들어 둬야 첫 "전체 재생"이 사용자 탭 안에서
   *  시작된다(모바일은 탭 바깥의 자동재생을 막는다). 호스트가 아직 없으면 등록되는 즉시 만든다. */
  preload() {
    wantPreload = true;
    if (host) void createPlayer(host);
  },

  /** 큐를 통째로 바꿔 startIndex 곡부터 재생. 반드시 사용자 탭 핸들러에서 부를 것. */
  playQueue(queue: Track[], startIndex: number, label: string) {
    if (queue.length === 0) return;
    store().set({
      queue,
      index: startIndex,
      label,
      playing: true,
      position: 0,
      duration: 0,
      playToken: store().playToken + 1,
    });
    loadCurrent();
  },

  toggle() {
    if (!player || !ready) return;
    if (store().playing) player.pauseVideo();
    else player.playVideo();
  },

  /** auto 가 true 면 곡이 끝나서 넘어가는 것 — 마지막 곡이면 멈춘다. */
  next(auto = false) {
    const { queue, index } = store();
    if (index + 1 >= queue.length) {
      if (auto) store().set({ playing: false, position: 0 });
      return;
    }
    store().set({ index: index + 1, playing: true, position: 0, duration: 0, playToken: store().playToken + 1 });
    loadCurrent();
  },

  prev() {
    const { queue, index, position } = store();
    // 3초 넘게 들었으면 처음으로, 아니면 이전 곡. 음악 앱의 관례다.
    if (position > 3 || index === 0) {
      player?.seekTo(0, true);
      return;
    }
    if (!queue[index - 1]) return;
    store().set({ index: index - 1, playing: true, position: 0, duration: 0, playToken: store().playToken + 1 });
    loadCurrent();
  },

  jump(index: number) {
    const { queue } = store();
    if (!queue[index]) return;
    store().set({ index, playing: true, position: 0, duration: 0, playToken: store().playToken + 1 });
    loadCurrent();
  },

  seek(seconds: number) {
    if (!player || !ready) return;
    player.seekTo(seconds, true);
    store().set({ position: seconds });
  },

  /** 큐를 비우고 멈춘다(재생 끝내기). */
  stop() {
    player?.pauseVideo();
    stopPolling();
    store().set({ queue: [], index: 0, playing: false, sheetOpen: false, position: 0, duration: 0 });
  },
};
