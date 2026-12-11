import type { Conti } from "../types/conti";

export interface RankedSong {
  /** 제목 + 아티스트. 링크가 달라도 같은 곡이면 하나로 묶는 열쇠 */
  key: string;
  title: string;
  artist: string | null;
  count: number;
  lastDate: string;
}

/** 로컬 기준 오늘(YYYY-MM-DD). toISOString 은 UTC 라 한국에서 자정 직후에 하루 어긋난다. */
export function todayStr(): string {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
}

/** 아직 안 지난 콘티는 "불린" 기록이 아니라 예정이다 — 집계에서 뺀다. */
export function pastContis(contis: Conti[]): Conti[] {
  const today = todayStr();
  return contis.filter((c) => c.date <= today);
}

/** 곡 랭킹. 엑셀 "곡별 집계"는 링크가 다르면 같은 곡을 갈라 셌다(이곳에서 3회+2회).
 *  여기서는 제목+아티스트로 묶는다. 같은 횟수면 최근에 부른 곡이 위다. */
export function buildRanking(contis: Conti[], artist?: string): RankedSong[] {
  const map = new Map<string, RankedSong>();
  for (const conti of contis) {
    for (const s of conti.songs) {
      if (artist && s.artist !== artist) continue;
      const key = `${s.title}\u0000${s.artist ?? ""}`;
      const prev = map.get(key);
      if (prev) {
        prev.count += 1;
        if (conti.date > prev.lastDate) prev.lastDate = conti.date;
      } else {
        map.set(key, { key, title: s.title, artist: s.artist, count: 1, lastDate: conti.date });
      }
    }
  }
  return [...map.values()].sort(
    (a, b) => b.count - a.count || (a.lastDate < b.lastDate ? 1 : -1)
  );
}

/** 아티스트별 찬양 횟수, 많은 순. 칩 필터에 쓴다. */
export function artistCounts(contis: Conti[]): [string, number][] {
  const map = new Map<string, number>();
  for (const c of contis) {
    for (const s of c.songs) {
      if (!s.artist) continue;
      map.set(s.artist, (map.get(s.artist) ?? 0) + 1);
    }
  }
  return [...map.entries()].sort((a, b) => b[1] - a[1]);
}

export function leaderNames(contis: Conti[]): string[] {
  const map = new Map<string, number>();
  for (const c of contis) {
    if (!c.leader_name) continue;
    map.set(c.leader_name, (map.get(c.leader_name) ?? 0) + 1);
  }
  return [...map.entries()].sort((a, b) => b[1] - a[1]).map(([n]) => n);
}

export function formatContiDate(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  const thisYear = new Date().getFullYear();
  return y === thisYear ? `${m}월 ${d}일` : `${y}년 ${m}월 ${d}일`;
}
