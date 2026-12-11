import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm, useWatch } from "react-hook-form";
import { motion, AnimatePresence } from "motion/react";
import { Camera, Check, ChevronLeft, MousePointer2 } from "lucide-react";
import toast from "react-hot-toast";
import TextField from "../../components/ui/TextField";
import Button from "../../components/ui/Button";
import { supabase } from "../../lib/supabase";
import { useAuthStore } from "../../store/authStore";
import { uploadAvatar } from "../../lib/uploadAvatar";
import { POSITIONS } from "../../constants/worship";

// "나"를 나타내는 색. 시트에서 내 자리를 남의 자리와 구분하는 용도라 Primary(파랑)와 다른
// 보라를 쓴다(시안 확정값). 온보딩 두 장면 안에서만 쓴다.
const ME = "#8B3DFF";
const FRIENDS = ["/onboarding/friend1.jpg", "/onboarding/friend2.jpg", "/onboarding/friend3.jpg"];

type Step = 0 | 1 | 2 | 3;

/** 첫 로그인 온보딩 4장: 환영 → 팀·포지션 → 내 정보 → 완료.
 *  `/member/setup` 이 이름·포지션 없는 사람을 받는 자리라 저장은 3장 끝에서 한 번만 한다. */
export default function OnboardingFlow() {
  const navigate = useNavigate();
  const { user, userProfile, fetchUserProfile } = useAuthStore();
  const [step, setStep] = useState<Step>(0);
  const [team, setTeam] = useState(userProfile?.team ?? "나누리");
  const [positions, setPositions] = useState<string[]>(userProfile?.position ?? []);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(userProfile?.avatar_url ?? null);
  const [submitting, setSubmitting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const { register, handleSubmit, control, formState: { errors } } = useForm<{ name: string; phone: string }>({
    defaultValues: { name: userProfile?.name ?? "", phone: userProfile?.phone ?? "" },
  });
  const nameValue = useWatch({ control, name: "name" });

  const togglePosition = (p: string) =>
    setPositions((cur) => (cur.includes(p) ? cur.filter((x) => x !== p) : [...cur, p]));

  const onAvatar = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const finish = async (values: { name: string; phone: string }) => {
    if (!user) return;
    setSubmitting(true);
    let avatar_url = userProfile?.avatar_url ?? null;
    try {
      if (avatarFile) avatar_url = await uploadAvatar(avatarFile, user.id);
    } catch {
      toast.error("사진 업로드에 실패했어요. 나중에 프로필에서 다시 올릴 수 있어요");
    }
    const { error } = await supabase.from("user_profiles").upsert({
      id: user.id,
      name: values.name.trim(),
      team,
      position: positions,
      phone: values.phone || null,
      avatar_url,
    });
    if (error) {
      console.error("[OnboardingFlow] upsert error:", error);
      setSubmitting(false);
      toast.error("저장에 실패했어요");
      return;
    }
    // 4장은 저장 뒤에 보여 준다. 프로필이 이미 채워졌어도 이 컴포넌트는 부모가 고정해
    // 둔 값(isOnboarding)으로 유지되므로 편집 폼으로 바뀌지 않는다.
    await fetchUserProfile().catch(() => {});
    setSubmitting(false);
    setStep(3);
  };

  return (
    <div className="flex-1 flex flex-col w-full max-w-md mx-auto px-5"
      style={{ paddingBottom: "calc(1.5rem + env(safe-area-inset-bottom))" }}>
      <div className="h-12 flex items-center">
        {(step === 1 || step === 2) && (
          <button type="button" aria-label="뒤로" onClick={() => setStep((s) => (s - 1) as Step)}
            className="-ml-2 flex h-10 w-10 items-center justify-center rounded-full text-label-normal active:bg-bg-alternative">
            <ChevronLeft size={24} />
          </button>
        )}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={step} className="flex-1 flex flex-col"
          initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }}
          transition={{ duration: 0.2 }}
        >
          {step === 0 && (
            <>
              <div className="flex-1 flex items-center justify-center"><WelcomeArt /></div>
              <h1 className="text-title3 font-bold text-label-normal">찬양팀 일원이 된 걸 환영해요</h1>
              <p className="mt-2 mb-8 text-body1 text-label-neutral">
                매주 찬양팀으로 봉사할 수 있는 분들을 체크하고 있어요. 가능한 날짜에 체크를 해주세요.
              </p>
              <Button onClick={() => setStep(1)}>시작하기</Button>
            </>
          )}

          {step === 1 && (
            <>
              <h1 className="text-title3 font-bold text-label-normal">당신의 보직을 알려주세요</h1>
              <div className="mt-6 flex gap-2">
                {["나누리", "섬김이"].map((t) => (
                  <button key={t} type="button" onClick={() => setTeam(t)}
                    className={`flex-1 py-3 rounded-field text-body2 font-semibold transition active:scale-[0.98] ${
                      team === t ? "bg-primary-normal text-static-white" : "bg-bg-normal text-label-neutral shadow-xsmall"
                    }`}>
                    {t}
                  </button>
                ))}
              </div>
              <div className="mt-6 flex items-baseline justify-between">
                <span className="text-label2 font-medium text-label-normal">포지션</span>
                <span className="text-caption1 text-label-neutral">여러 개 골라도 돼요</span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {POSITIONS.map((p) => {
                  const on = positions.includes(p);
                  return (
                    <button key={p} type="button" onClick={() => togglePosition(p)} aria-pressed={on}
                      className={`rounded-full px-4 py-2 text-label1 font-semibold transition active:scale-95 ${
                        on ? "bg-primary-normal text-static-white" : "bg-bg-normal text-label-neutral border border-line-solid"
                      }`}>
                      {p}
                    </button>
                  );
                })}
              </div>
              <p className="mt-4 text-caption1 text-label-neutral">포지션을 골라야 찬양팀 시트에 이름이 떠요</p>
              <div className="flex-1" />
              <Button disabled={positions.length === 0} onClick={() => setStep(2)}>다음</Button>
            </>
          )}

          {step === 2 && (
            <form onSubmit={handleSubmit(finish)} className="flex-1 flex flex-col">
              <h1 className="text-title3 font-bold text-label-normal">내 정보를 확인해 주세요</h1>
              <div className="flex flex-col items-center gap-2 py-6">
                <button type="button" onClick={() => fileRef.current?.click()} aria-label="사진 변경"
                  className="relative active:scale-95 transition">
                  <div className="w-24 h-24 rounded-full overflow-hidden flex items-center justify-center bg-status-bg-active text-primary-normal text-title1 font-bold">
                    {avatarPreview
                      ? <img src={avatarPreview} alt="" className="w-full h-full object-cover" />
                      : (nameValue?.slice(0, 1) || <Camera size={30} />)}
                  </div>
                  <span className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-primary-normal text-static-white flex items-center justify-center shadow-small">
                    <Camera size={15} />
                  </span>
                </button>
                <p className="text-label2 text-label-neutral">사진은 나중에 정해도 돼요</p>
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onAvatar} />
              </div>
              <div className="flex flex-col gap-4">
                <TextField label="이름" placeholder="이름을 입력하세요" error={errors.name?.message}
                  {...register("name", { required: "이름을 입력해주세요", validate: (v) => !!v.trim() || "이름을 입력해주세요" })} />
                <TextField label="연락처 (선택)" type="tel" placeholder="010-0000-0000" {...register("phone")} />
              </div>
              <div className="flex-1" />
              <Button type="submit" loading={submitting} loadingText="저장 중...">완료</Button>
            </form>
          )}

          {step === 3 && (
            <>
              <div className="flex-1 flex flex-col items-center justify-center gap-6">
                <JoinArt />
                <div className="text-center">
                  <span className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-status-bg-active text-primary-normal">
                    <Check size={22} />
                  </span>
                  <h1 className="text-title3 font-bold text-label-normal">준비됐어요</h1>
                  <p className="mt-2 text-body1 text-label-neutral">
                    이제 시트에서 내 자리를 눌러<br />설 수 있는 주일을 표시해요
                  </p>
                </div>
              </div>
              <Button onClick={() => navigate("/worship", { replace: true })}>찬양팀 시트 보기</Button>
            </>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

// ── 1장 그림: 슬롯 줄 + 커서가 내 자리를 눌러 "나"로 채운다 ─────────────────
function WelcomeArt() {
  const slots = [0, 1, 2, 3];
  const MY = 2;
  return (
    <div className="relative w-full max-w-[300px]">
      <style>{`
        @keyframes ob-pop { 0% { transform: scale(.6); opacity: 0 } 100% { transform: scale(1); opacity: 1 } }
        @keyframes ob-ring { 0%,100% { box-shadow: 0 0 0 0 ${ME}55 } 50% { box-shadow: 0 0 0 8px ${ME}00 } }
        @keyframes ob-fill { 0%,45% { background: transparent; color: transparent } 55%,100% { background: ${ME}; color: #fff } }
        @keyframes ob-cursor { 0% { transform: translate(60px,50px); opacity: 0 } 15% { opacity: 1 } 45% { transform: translate(0,0) scale(1) } 52% { transform: translate(0,0) scale(.85) } 60%,92% { transform: translate(0,0) scale(1); opacity: 1 } 100% { transform: translate(0,0); opacity: 0 } }
      `}</style>
      <div className="grid grid-cols-4 gap-3">
        {slots.map((i) => (
          <div key={i} className="relative aspect-square">
            <div
              className="flex h-full w-full items-center justify-center rounded-field border-2 border-dashed border-line-solid bg-bg-normal text-label1 font-bold"
              style={i === MY
                ? { borderColor: ME, animation: `ob-pop .4s ${i * 0.1}s both, ob-ring 1.8s ${0.6}s infinite, ob-fill 4s 0.4s infinite` }
                : { animation: `ob-pop .4s ${i * 0.1}s both`, background: "var(--color-status-bg-active)", borderStyle: "solid", borderColor: "transparent" }}
            >
              {i === MY ? "나" : ""}
            </div>
            {i === MY && (
              <MousePointer2 size={26} fill="#171719" color="#fff"
                className="pointer-events-none absolute -bottom-3 left-1/2 drop-shadow"
                style={{ animation: "ob-cursor 4s 0.4s infinite both" }} />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// ── 4장 그림: 가운데 "나"에게 팀원이 하나씩 날아와 합류 ──────────────────────
function JoinArt() {
  const D = 4.5;
  const from = [{ x: -120, y: -90 }, { x: 120, y: -90 }, { x: 0, y: 130 }];
  const to = [{ x: -62, y: -38 }, { x: 62, y: -38 }, { x: 0, y: 66 }];
  const at = [0.21, 0.43, 0.65];
  return (
    <div className="relative h-56 w-56">
      <style>{`
        @keyframes ob-me { 0%,100% { transform: scale(1) } ${at.map((a) => `${a * 100 + 1}% { transform: scale(1.12) } ${a * 100 + 6}% { transform: scale(1) }`).join(" ")} }
        ${at.map((a, i) => `@keyframes ob-rip${i} { 0%,${a * 100}% { transform: scale(1); opacity: 0 } ${a * 100 + 0.5}% { transform: scale(1); opacity: .5 } ${a * 100 + 9}%,100% { transform: scale(2.2); opacity: 0 } }`).join("\n")}
        ${from.map((f, i) => `@keyframes ob-h${i} { 0%,${at[i] * 100 - 8}% { transform: translate(${f.x}px,${f.y}px) scale(.5); opacity: 0 } ${at[i] * 100}% { transform: translate(${to[i].x}px,${to[i].y}px) scale(1); opacity: 1 } 92% { transform: translate(${to[i].x}px,${to[i].y}px) scale(1); opacity: 1 } 100% { transform: translate(${to[i].x}px,${to[i].y}px) scale(1); opacity: 0 } }`).join("\n")}
      `}</style>
      <div className="absolute inset-0 flex items-center justify-center">
        {at.map((_, i) => (
          <span key={i} className="absolute h-16 w-16 rounded-full"
            style={{ border: `2px solid ${ME}`, opacity: 0, animation: `ob-rip${i} ${D}s .2s infinite` }} />
        ))}
        <div className="relative z-10 flex h-16 w-16 items-center justify-center rounded-full text-title3 font-bold text-static-white"
          style={{ background: ME, animation: `ob-me ${D}s .2s infinite` }}>
          나
        </div>
        {FRIENDS.map((src, i) => (
          <img key={src} src={src} alt="" className="absolute z-20 h-14 w-14 rounded-full border-2 border-bg-normal object-cover shadow-small"
            style={{ animation: `ob-h${i} ${D}s .2s infinite both` }} />
        ))}
      </div>
    </div>
  );
}
