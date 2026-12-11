import { create } from "zustand";

export interface Track {
  id: string;
  videoId: string;
  title: string;
  artist: string | null;
}

/** 재생 UI 상태. 영상 자체는 lib/player.ts 의 컨트롤러가 쥐고 있고, 여기엔 화면이 그릴 값만 둔다. */
interface PlayerState {
  queue: Track[];
  index: number;
  /** "12월 6일 콘티" 같은 큐 이름 */
  label: string;
  playing: boolean;
  sheetOpen: boolean;
  position: number;
  duration: number;
  /** 같은 곡을 다시 눌러도 effect 가 다시 돌도록 매번 올린다 */
  playToken: number;
  set: (patch: Partial<Omit<PlayerState, "set">>) => void;
}

export const usePlayerStore = create<PlayerState>((set) => ({
  queue: [],
  index: 0,
  label: "",
  playing: false,
  sheetOpen: false,
  position: 0,
  duration: 0,
  playToken: 0,
  set: (patch) => set(patch),
}));
