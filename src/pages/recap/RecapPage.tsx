import { useEffect, useMemo, useState } from "react";
import { Play } from "lucide-react";
import { useContis } from "../../hooks/useContis";
import { usePlayerStore, type Track } from "../../store/playerStore";
import { playerController } from "../../lib/player";
import { parseYouTubeId } from "../../lib/youtube";
import {
  artistCounts, buildRanking, formatContiDate, leaderNames, pastContis, todayStr,
} from "../../lib/contiStats";
import { PAGE_BOTTOM_PAD } from "../../constants/layout";
import type { Conti } from "../../types/conti";

type View = "ranking" | "playlist";

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button" onClick={onClick}
      className={`shrink-0 rounded-full px-3.5 py-1.5 text-label2 font-semibold transition ${
        active ? "bg-primary-normal text-static-white" : "bg-bg-normal text-label-neutral border border-line-solid"
      }`}
    >
      {children}
    </button>
  );
}

function Ranking({ contis }: { contis: Conti[] }) {
  const [artist, setArtist] = useState<string | null>(null);
  const past = useMemo(() => pastContis(contis), [contis]);
  const artists = useMemo(() => artistCounts(past), [past]);
  const all = useMemo(() => buildRanking(past), [past]);
  const rows = useMemo(() => buildRanking(past, artist ?? undefined).slice(0, 8), [past, artist]);

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-3 gap-2">
        {[
          ["콘티", `${past.length}주`],
          ["서로 다른 곡", `${all.length}곡`],
          ["총 찬양", `${all.reduce((n, s) => n + s.count, 0)}번`],
        ].map(([k, v]) => (
          <div key={k} className="rounded-card bg-bg-normal px-3 py-3 shadow-xsmall">
            <p className="text-caption1 text-label-neutral">{k}</p>
            <p className="text-headline2 font-bold text-label-normal">{v}</p>
          </div>
        ))}
      </div>

      <div className="-mx-5 flex gap-2 overflow-x-auto px-5">
        <Chip active={artist === null} onClick={() => setArtist(null)}>전체</Chip>
        {artists.map(([name]) => (
          <Chip key={name} active={artist === name} onClick={() => setArtist(name)}>{name}</Chip>
        ))}
      </div>

      <ol className="flex flex-col rounded-card bg-bg-normal shadow-xsmall">
        {rows.map((s, i) => (
          <li key={s.key} className="flex items-center gap-3 border-b border-line-solid px-4 py-3 last:border-b-0">
            <span className={`w-6 text-center text-body1 font-bold ${i < 3 ? "text-primary-normal" : "text-label-neutral"}`}>{i + 1}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-body2 font-semibold text-label-normal">{s.title}</span>
              {s.artist && <span className="block truncate text-caption1 text-label-neutral">{s.artist}</span>}
            </span>
            <span className="text-label2 font-semibold text-label-neutral">{s.count}회</span>
          </li>
        ))}
        {rows.length === 0 && <li className="px-4 py-8 text-center text-body2 text-label-neutral">아직 기록이 없어요</li>}
      </ol>
    </div>
  );
}

function toQueue(conti: Conti): Track[] {
  return conti.songs.flatMap((s) => {
    const videoId = parseYouTubeId(s.youtube_url);
    return videoId ? [{ id: s.id, videoId, title: s.title, artist: s.artist }] : [];
  });
}

function Playlist({ contis }: { contis: Conti[] }) {
  const [leader, setLeader] = useState<string | null>(null);
  const leaders = useMemo(() => leaderNames(contis), [contis]);
  const today = todayStr();
  const list = leader ? contis.filter((c) => c.leader_name === leader) : contis;

  const play = (conti: Conti) => {
    const queue = toQueue(conti);
    playerController.playQueue(queue, 0, `${formatContiDate(conti.date)} 콘티`);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="-mx-5 flex gap-2 overflow-x-auto px-5">
        <Chip active={leader === null} onClick={() => setLeader(null)}>전체</Chip>
        {leaders.map((n) => (
          <Chip key={n} active={leader === n} onClick={() => setLeader(n)}>{n}</Chip>
        ))}
      </div>

      {list.map((conti) => {
        const upcoming = conti.date > today;
        const playable = toQueue(conti).length > 0;
        return (
          <section key={conti.id} className="rounded-card bg-bg-normal p-4 shadow-xsmall">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="text-body1 font-bold text-label-normal">{formatContiDate(conti.date)}</h3>
                  {upcoming && (
                    <span className="rounded-full bg-status-bg-active px-2 py-0.5 text-caption1 font-semibold text-primary-normal">예정</span>
                  )}
                </div>
                {conti.leader_name && (
                  <p className="text-caption1 text-label-neutral">{conti.leader_name} 인도자{conti.topic ? ` · ${conti.topic}` : ""}</p>
                )}
              </div>
              {playable && (
                <button
                  type="button" onClick={() => play(conti)}
                  className="flex shrink-0 items-center gap-1 rounded-field bg-primary-normal px-3 py-2 text-label2 font-semibold text-static-white active:opacity-90"
                >
                  <Play size={14} fill="currentColor" /> 전체 재생
                </button>
              )}
            </div>
            <ol className="mt-3 flex flex-col gap-2">
              {conti.songs.map((s) => (
                <li key={s.id} className="flex items-baseline gap-3">
                  <span className="w-4 text-center text-caption1 font-semibold text-label-neutral">{s.position}</span>
                  <span className="min-w-0 flex-1 truncate text-body2 text-label-normal">{s.title}</span>
                  {s.artist && <span className="shrink-0 text-caption1 text-label-neutral">{s.artist}</span>}
                </li>
              ))}
            </ol>
          </section>
        );
      })}
    </div>
  );
}

export default function RecapPage() {
  const [view, setView] = useState<View>("ranking");
  const { data, isLoading, isError } = useContis();
  const hasQueue = usePlayerStore((s) => s.queue.length > 0);

  // 플레이어를 미리 만들어 둔다 — 첫 "전체 재생"이 사용자 탭 안에서 바로 시작되려면 필요하다.
  useEffect(() => { playerController.preload(); }, []);

  return (
    <div
      className="flex flex-col gap-4 px-5 pt-6"
      // 미니 플레이어(약 4.5rem)가 떠 있으면 그만큼 더 비운다.
      style={{ paddingBottom: hasQueue ? "calc(10.5rem + env(safe-area-inset-bottom))" : PAGE_BOTTOM_PAD }}
    >
      <h1 className="text-title3 font-bold text-label-normal">회고</h1>

      <div className="grid grid-cols-2 rounded-field bg-fill-normal/10 p-1" role="tablist">
        {([["ranking", "랭킹"], ["playlist", "플레이리스트"]] as const).map(([k, label]) => (
          <button
            key={k} type="button" role="tab" aria-selected={view === k}
            onClick={() => setView(k)}
            className={`rounded-[10px] py-2 text-label1 font-semibold transition ${
              view === k ? "bg-bg-normal text-label-normal shadow-xsmall" : "text-label-neutral"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {isLoading && <p className="py-10 text-center text-body2 text-label-neutral">불러오는 중…</p>}
      {isError && <p className="py-10 text-center text-body2 text-status-negative">콘티를 불러오지 못했어요</p>}
      {data && (view === "ranking" ? <Ranking contis={data} /> : <Playlist contis={data} />)}
    </div>
  );
}
