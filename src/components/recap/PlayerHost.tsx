import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, ExternalLink, Pause, Play, SkipBack, SkipForward, X } from "lucide-react";
import { usePlayerStore } from "../../store/playerStore";
import { playerController } from "../../lib/player";

function fmt(sec: number): string {
  if (!isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

/** 미니 플레이어 + 재생 시트. Layout 에 한 번만 마운트한다.
 *
 *  유튜브 영상 요소는 시트 안에 **항상** 마운트돼 있다. 시트를 닫아도 DOM 에서 빼지 않고
 *  화면 밖으로만 내려, 탭을 옮기거나 시트를 닫아도 소리가 안 끊긴다. */
export default function PlayerHost({ barBottom }: { barBottom: string }) {
  const { queue, index, label, playing, sheetOpen, position, duration, set } = usePlayerStore();
  const hostRef = useRef<HTMLDivElement>(null);
  const track = queue[index];
  const active = queue.length > 0;
  const pct = duration > 0 ? Math.min(100, (position / duration) * 100) : 0;

  useEffect(() => {
    playerController.registerHost(hostRef.current);
    return () => playerController.registerHost(null);
  }, []);

  return (
    <>
      {/* ── 미니 플레이어 ───────────────────────── */}
      <AnimatePresence>
        {active && track && !sheetOpen && (
          <motion.div
            key="mini"
            className="pointer-events-none absolute inset-x-0 flex justify-center px-4"
            style={{ bottom: barBottom }}
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.18 }}
          >
            <div className="pointer-events-auto relative w-full overflow-hidden rounded-card bg-bg-normal shadow-large">
              <div className="flex items-center gap-3 p-2.5 pr-2">
                <button
                  type="button"
                  onClick={() => set({ sheetOpen: true })}
                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  aria-label="재생 화면 열기"
                >
                  <img
                    src={`https://i.ytimg.com/vi/${track.videoId}/default.jpg`}
                    alt=""
                    className="h-11 w-11 shrink-0 rounded-lg bg-bg-alternative object-cover"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-label1 font-semibold text-label-normal">{track.title}</span>
                    <span className="block truncate text-caption1 text-label-neutral">
                      {track.artist ? `${track.artist} · ` : ""}{label} {index + 1}/{queue.length}
                    </span>
                  </span>
                </button>
                <button
                  type="button" onClick={() => playerController.toggle()}
                  aria-label={playing ? "일시정지" : "재생"}
                  className="flex h-10 w-10 items-center justify-center rounded-full text-label-normal active:bg-bg-alternative"
                >
                  {playing ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" />}
                </button>
                <button
                  type="button" onClick={() => playerController.next()}
                  disabled={index + 1 >= queue.length}
                  aria-label="다음 곡"
                  className="flex h-10 w-10 items-center justify-center rounded-full text-label-normal active:bg-bg-alternative disabled:text-label-disable"
                >
                  <SkipForward size={20} fill="currentColor" />
                </button>
              </div>
              <div className="h-0.5 w-full bg-line-solid">
                <div className="h-full bg-primary-normal" style={{ width: `${pct}%` }} />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── 재생 시트 ────────────────────────────── */}
      <div
        className={`fixed inset-0 z-[100] flex items-end justify-center ${sheetOpen ? "" : "pointer-events-none"}`}
        aria-hidden={!sheetOpen}
      >
        <motion.div
          className="absolute inset-0"
          style={{ background: "rgba(23,23,25,0.45)", backdropFilter: "blur(4px)" }}
          animate={{ opacity: sheetOpen ? 1 : 0 }} transition={{ duration: 0.15 }}
          onClick={() => set({ sheetOpen: false })}
        />
        <motion.div
          className="relative flex max-h-[92vh] w-full max-w-md flex-col gap-4 bg-bg-elevated px-6 pt-3 shadow-xlarge"
          style={{
            borderTopLeftRadius: "var(--radius-sheet)",
            borderTopRightRadius: "var(--radius-sheet)",
            paddingBottom: "calc(1.75rem + env(safe-area-inset-bottom))",
          }}
          initial={false}
          animate={{ y: sheetOpen ? 0 : "105%" }}
          transition={{ type: "spring", stiffness: 300, damping: 32 }}
        >
          <div className="mx-auto mb-1 h-1 w-10 rounded-full bg-fill-strong" />
          <div className="flex items-center justify-between">
            <button
              type="button" onClick={() => set({ sheetOpen: false })} aria-label="내리기"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-bg-alternative text-label-neutral active:scale-95"
            >
              <ChevronDown size={18} />
            </button>
            <span className="text-label2 font-medium text-label-neutral">{label}</span>
            <button
              type="button" aria-label="재생 끝내기"
              onClick={() => { playerController.stop(); }}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-bg-alternative text-label-neutral active:scale-95"
            >
              <X size={16} />
            </button>
          </div>

          <div className="flex min-h-0 flex-col gap-4 overflow-y-auto">
            <div className="aspect-video w-full overflow-hidden rounded-card bg-label-strong" ref={hostRef} />

            {track && (
              <div>
                <p className="text-headline2 font-bold text-label-normal">{track.title}</p>
                {track.artist && <p className="text-body2 text-label-neutral">{track.artist}</p>}
              </div>
            )}

            <div>
              <input
                type="range" min={0} max={Math.max(duration, 1)} step={1} value={Math.min(position, duration || 1)}
                onChange={(e) => playerController.seek(Number(e.target.value))}
                aria-label="재생 위치"
                className="h-1 w-full cursor-pointer accent-primary-normal"
              />
              <div className="mt-1 flex justify-between text-caption1 text-label-neutral">
                <span>{fmt(position)}</span><span>{fmt(duration)}</span>
              </div>
            </div>

            <div className="flex items-center justify-center gap-6">
              <button type="button" onClick={() => playerController.prev()} aria-label="이전 곡"
                className="flex h-11 w-11 items-center justify-center rounded-full text-label-normal active:bg-bg-alternative">
                <SkipBack size={24} fill="currentColor" />
              </button>
              <button type="button" onClick={() => playerController.toggle()} aria-label={playing ? "일시정지" : "재생"}
                className="flex h-14 w-14 items-center justify-center rounded-full bg-primary-normal text-static-white active:opacity-90">
                {playing ? <Pause size={26} fill="currentColor" /> : <Play size={26} fill="currentColor" />}
              </button>
              <button type="button" onClick={() => playerController.next()} disabled={index + 1 >= queue.length} aria-label="다음 곡"
                className="flex h-11 w-11 items-center justify-center rounded-full text-label-normal active:bg-bg-alternative disabled:text-label-disable">
                <SkipForward size={24} fill="currentColor" />
              </button>
            </div>

            <ul className="flex flex-col">
              {queue.map((t, i) => (
                <li key={t.id}>
                  <button
                    type="button" onClick={() => playerController.jump(i)}
                    className="flex w-full items-center gap-3 rounded-field px-2 py-2.5 text-left active:bg-bg-alternative"
                  >
                    <span className={`w-5 text-center text-label2 font-semibold ${i === index ? "text-primary-normal" : "text-label-neutral"}`}>{i + 1}</span>
                    <span className="min-w-0 flex-1">
                      <span className={`block truncate text-body2 font-semibold ${i === index ? "text-primary-normal" : "text-label-normal"}`}>{t.title}</span>
                      {t.artist && <span className="block truncate text-caption1 text-label-neutral">{t.artist}</span>}
                    </span>
                  </button>
                </li>
              ))}
            </ul>

            {track && (
              <a
                href={`https://youtu.be/${track.videoId}`} target="_blank" rel="noreferrer"
                className="flex items-center justify-center gap-1.5 rounded-field border border-line-solid py-3 text-label1 font-semibold text-label-normal active:bg-bg-alternative"
              >
                <ExternalLink size={16} /> YouTube에서 열기
              </a>
            )}
          </div>
        </motion.div>
      </div>
    </>
  );
}
