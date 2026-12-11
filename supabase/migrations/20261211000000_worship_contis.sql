-- 회고: 지난 콘티(곡 목록) 기록 + 시드 (2026-12-11)
--
-- 무엇인가
--   찬양팀이 주일마다 부른 곡의 기록이다. 앱의 "회고" 탭이 읽어서 곡 랭킹과 날짜별
--   플레이리스트를 보여 준다. 원본은 엑셀 "찬양팀 콘티 곡 목록.xlsx" 의 `콘티별` 시트
--   (2025-12-28 ~ 2026-12-13, 35주 · 138곡)이고, 이 파일 아래쪽 INSERT 가 그 내용이다.
--
-- 두 개를 새로 만든다
--   worship_contis       주일 하나 = 한 행. 날짜 · 인도자 이름 · 주제
--   worship_conti_songs  그날 부른 곡. 순서 · 제목 · 아티스트 · 키 · 유튜브 링크
--
-- 읽기 전용이다
--   멤버는 읽기만 한다. 새 콘티는 지금은 대시보드(postgres)에서 넣는다 — 누가 어떻게
--   올릴지(인도자 화면? 관리자 앱?)는 아직 정하지 않았다. 정해지면 정책을 더한다.
--
-- ⚠ 이 DB 는 관리자 iOS 앱(NanuriAdmin)과 공유한다. worship_ 접두어는 이 웹앱 몫이다.
--   기존 테이블은 건드리지 않는다.

-- ═══════════════════════════════════════════════════════════════════
-- 1. 테이블
-- ═══════════════════════════════════════════════════════════════════
create table if not exists public.worship_contis (
    id           uuid        primary key default gen_random_uuid(),
    date         date        not null unique,           -- 주일 날짜
    leader_name  text,                                  -- 콘티를 올린 인도자. 이름 문자열 그대로(계정 연결 없음)
    topic        text,                                  -- 그날의 주제. 대부분 비어 있다
    created_at   timestamptz not null default now()
);

create table if not exists public.worship_conti_songs (
    id           uuid        primary key default gen_random_uuid(),
    conti_id     uuid        not null references public.worship_contis(id) on delete cascade,
    position     int         not null,                  -- 콘티 안 순서. 1부터
    title        text        not null,
    artist       text,
    song_key     text,                                  -- 코드 키(E, G …). 대부분 비어 있다
    youtube_url  text,
    created_at   timestamptz not null default now(),
    unique (conti_id, position)
);

create index if not exists worship_conti_songs_conti_idx on public.worship_conti_songs (conti_id, position);

-- ═══════════════════════════════════════════════════════════════════
-- 2. 권한 · RLS
-- ═══════════════════════════════════════════════════════════════════
-- ⚠ default privileges 가 새 테이블에 anon·authenticated 전권을 붙인다(docs/data-model.md).
--   전부 걷고 select 만 authenticated 에 준다. 쓰기 정책은 일부러 만들지 않았다.
alter table public.worship_contis      enable row level security;
alter table public.worship_conti_songs enable row level security;

revoke all on public.worship_contis      from anon, authenticated;
revoke all on public.worship_conti_songs from anon, authenticated;
grant select on public.worship_contis      to authenticated;
grant select on public.worship_conti_songs to authenticated;

-- "멤버"는 authenticated 롤로 가를 수 없다(익명 로그인도 받는다). 프로필 행의 존재로 판별한다.
drop policy if exists "contis_select_members" on public.worship_contis;
create policy "contis_select_members" on public.worship_contis
    for select to authenticated
    using (exists (select 1 from public.user_profiles p where p.id = auth.uid()));

drop policy if exists "conti_songs_select_members" on public.worship_conti_songs;
create policy "conti_songs_select_members" on public.worship_conti_songs
    for select to authenticated
    using (exists (select 1 from public.user_profiles p where p.id = auth.uid()));

-- ═══════════════════════════════════════════════════════════════════
-- 3. 시드 — 엑셀 `콘티별` 시트
-- ═══════════════════════════════════════════════════════════════════
-- 몇 번을 돌려도 같은 결과다(on conflict do nothing). 이미 있는 날짜는 건드리지 않는다.
insert into public.worship_contis (date, leader_name, topic) values
    ('2025-12-28', '변형섭', null),
    ('2026-01-04', '김예찬', null),
    ('2026-01-11', '김민진', null),
    ('2026-01-18', '변형섭', null),
    ('2026-01-25', '김예찬', null),
    ('2026-02-01', '변형섭', null),
    ('2026-02-08', '김예찬', null),
    ('2026-02-22', '변형섭', null),
    ('2026-03-06', '김예찬', '하나님이 찾으시는 자녀'),
    ('2026-03-15', '변형섭', null),
    ('2026-03-22', '김예찬', null),
    ('2026-04-12', '김예찬', null),
    ('2026-04-19', '변형섭', null),
    ('2026-04-26', '김예찬', null),
    ('2026-05-10', '김예찬', null),
    ('2026-05-17', '변형섭', null),
    ('2026-05-24', '김예찬', null),
    ('2026-06-14', '김예찬', null),
    ('2026-06-21', '변형섭', null),
    ('2026-06-28', '김예찬', '하나님의 은혜를 붙잡자!'),
    ('2026-07-19', '변형섭', null),
    ('2026-07-26', '김예찬', '하나님의 뜻을 이루어가는 사람'),
    ('2026-08-02', '변형섭', '하나님의 뜻을 이루어가는 사람'),
    ('2026-08-09', '김예찬', '하나님의 힘을 붙잡고 가는 사람'),
    ('2026-08-23', '변형섭', '오직 하나님만 의지하는 삶'),
    ('2026-09-06', '변형섭', '오직 하나님만 의지하는 삶'),
    ('2026-09-13', '김예찬', '주님을 따라가는 사람'),
    ('2026-09-20', '변형섭', null),
    ('2026-10-11', '김예찬', '만유의 주재 되시는 주님을 찬양하자!'),
    ('2026-10-25', '김예찬', '주의 음성을 듣는 부르짖는 사람'),
    ('2026-11-08', '김예찬', '예배자'),
    ('2026-11-15', '변형섭', null),
    ('2026-11-22', '김예찬', '주님만 바라보는 삶'),
    ('2026-12-06', '변형섭', '주님만 바라보는 삶'),
    ('2026-12-13', '김예찬', '그가 오신 이유') 
on conflict (date) do nothing;

insert into public.worship_conti_songs (conti_id, position, title, artist, song_key, youtube_url)
select c.id, v.position, v.title, v.artist, v.song_key, v.youtube_url
from (values
    ('2025-12-28'::date, 1, '주 은혜임을', '마커스', null, 'https://youtu.be/IXKSxNdWdxE'),
    ('2025-12-28'::date, 2, '이곳에서', '마커스', null, 'https://youtu.be/sIw4crTCkfc'),
    ('2025-12-28'::date, 3, '감사함으로', '마커스', null, 'https://youtu.be/8r-_4flpZOo'),
    ('2025-12-28'::date, 4, '깊어진 삶을 주께', '마커스', null, 'https://youtu.be/KEIUmybsN9U'),
    ('2026-01-04'::date, 1, '우리 주 이름으로 모였으니', '어노인팅', null, 'https://youtu.be/y9hfHpAhbTE'),
    ('2026-01-04'::date, 2, '내 평생에 가는 길 + 주 이름 찬양해', '아이자야씩스티원', null, 'https://youtu.be/Cc4hghp6icQ'),
    ('2026-01-04'::date, 3, '가장 높은 곳에서', '제이어스', null, 'https://youtu.be/LPHi-K3cCCU'),
    ('2026-01-04'::date, 4, '그가 오신 이유', '마커스', null, 'https://youtu.be/Altkr426q18'),
    ('2026-01-11'::date, 1, '무화과 나뭇잎이 마르고', '한성교회', 'E', 'https://youtu.be/0Jwmd1AIwoE'),
    ('2026-01-11'::date, 2, '말씀이 육신되어', '제이어스', 'E', 'https://youtu.be/TDJ6K5R-rpk'),
    ('2026-01-11'::date, 3, '밝은 빛이 가득해', '위러브', 'E', 'https://youtu.be/r5TZ5XeXIbc'),
    ('2026-01-11'::date, 4, '주님은 내 호흡', '아이자야', 'G', 'https://youtu.be/2vB9WBXCXZA'),
    ('2026-01-18'::date, 1, '지금 이 자리에서', '마커스', null, 'https://youtu.be/ByD_mmzjt2Q'),
    ('2026-01-18'::date, 2, '날 향한 계획', '마커스', null, 'https://youtu.be/Ie4t5vvIu_k'),
    ('2026-01-18'::date, 3, '내 마음 다해', '마커스', null, 'https://youtu.be/etQlRaWHtP8'),
    ('2026-01-18'::date, 4, '하나님은 너를 지키시는자', '피아워십', null, 'https://youtu.be/x-E-GE_uPZI'),
    ('2026-01-25'::date, 1, '우리 주 이름으로 모였으니', '어노인팅', null, 'https://youtu.be/y9hfHpAhbTE'),
    ('2026-01-25'::date, 2, '나를 향한 주의 사랑', '제이어스', null, 'https://youtu.be/DPFWcaIiBTY'),
    ('2026-01-25'::date, 3, '함께 지어져 가네', '팀룩워십', null, 'https://youtu.be/TtH4qHWdTto'),
    ('2026-01-25'::date, 4, '은혜 아래 있네', '아이자야씩스티원', null, 'https://youtu.be/MQ1CPu5SHzw'),
    ('2026-02-01'::date, 1, '함께 지어져 가네', '팀룩워십', null, 'https://youtu.be/TtH4qHWdTto'),
    ('2026-02-01'::date, 2, '이곳에서', '마커스', 'F', 'https://youtu.be/sIw4crTCkfc'),
    ('2026-02-01'::date, 3, '온 맘 다해', '마커스', null, 'https://youtu.be/J9oxzW4faNM'),
    ('2026-02-01'::date, 4, '전능하신 나의 주 하나님은', '마커스', null, 'https://youtu.be/HSQPraEaDzg'),
    ('2026-02-08'::date, 1, '사랑하셔서 오시었네', '마커스', null, 'https://youtu.be/ausHD4EtUDY'),
    ('2026-02-08'::date, 2, '놀라우신 은혜', '아이자야씩스티원', null, 'https://youtu.be/z6gRBUjfKpk'),
    ('2026-02-08'::date, 3, '주님의 사랑', '마커스', null, 'https://youtu.be/2omkAfYtcsE'),
    ('2026-02-08'::date, 4, '주의 자녀로 산다는 것은 + 보라 너희는 두려워 말고', '기프티드', null, 'https://youtu.be/81fDH1ATI3A'),
    ('2026-02-22'::date, 1, '감사함으로', '마커스', null, 'https://youtu.be/8r-_4flpZOo'),
    ('2026-02-22'::date, 2, '예수 열방의 소망', '마커스', null, 'https://youtu.be/iakl9G0X81Y'),
    ('2026-02-22'::date, 3, '그 사랑', '마커스', null, 'https://youtu.be/_NAzXDrSJGI'),
    ('2026-02-22'::date, 4, '주 품에', '어노인팅', null, 'https://youtu.be/RZoKPqDvGv4'),
    ('2026-03-06'::date, 1, '주께 가까이', '어노인팅', null, 'https://youtu.be/PXo_-_BaY_E'),
    ('2026-03-06'::date, 2, '태산을 넘어 험곡에 가도', '아이자야씩스티원', null, 'https://youtu.be/SRxl0RSGIBU'),
    ('2026-03-06'::date, 3, '갈 길을 밝히 보이시니 + 내게 강같은 평화', '어노인팅', null, 'https://youtu.be/08F4mCbyc2k'),
    ('2026-03-06'::date, 4, '모든 열방 주 볼 때 까지 + 물이 바다 덮음같이', '아이자야씩스티원', null, 'https://youtu.be/TWJ8u4hdJ0M'),
    ('2026-03-15'::date, 1, '예배합니다', '어노인팅', null, 'https://youtu.be/3tS9GKBdqvU'),
    ('2026-03-15'::date, 2, '내게 대단한 믿음 없어도', '마커스', null, 'https://youtu.be/MEe7PZFszXg'),
    ('2026-03-15'::date, 3, '주님 말씀하시면', '마커스', null, 'https://youtu.be/TyC4rhee2S8'),
    ('2026-03-15'::date, 4, '믿음으로 서리라', '마커스', null, 'https://youtu.be/iQ-vNfOCvUE'),
    ('2026-03-22'::date, 1, '그가 오신 이유', '마커스', null, 'https://youtu.be/Altkr426q18'),
    ('2026-03-22'::date, 2, '날 향한 계획', '마커스', null, 'https://youtu.be/yotfz6mIABc'),
    ('2026-03-22'::date, 3, '이곳에서', '마커스', null, 'https://youtu.be/WEEiNjxt4bw'),
    ('2026-03-22'::date, 4, '주님 큰 영광 받으소서 | 내가 소망하는 아버지 나라', '아이자야씩스티원', null, 'https://youtu.be/4buUHFAzH_Y'),
    ('2026-04-12'::date, 1, '시간을 뚫고', '위러브', null, 'https://youtu.be/A0FUMbDKmLA'),
    ('2026-04-12'::date, 2, '왕되신 주께 감사하세', '마커스', null, 'https://youtu.be/QhzJS484xvY'),
    ('2026-04-12'::date, 3, '예수 열방의 소망', '어노인팅', null, 'https://youtu.be/aCAyftWOCzw'),
    ('2026-04-12'::date, 4, '은혜 아래 있네', '아이자야씩스티원', null, 'https://youtu.be/MQ1CPu5SHzw'),
    ('2026-04-19'::date, 1, '오직 예수뿐이네', '마커스', null, 'https://youtu.be/gfNH21Q9tOk'),
    ('2026-04-19'::date, 2, '왕되신 주께 감사하세', '마커스', null, 'https://youtu.be/QhzJS484xvY'),
    ('2026-04-19'::date, 3, '예수 열방의 소망', '어노인팅', null, 'https://youtu.be/aCAyftWOCzw'),
    ('2026-04-19'::date, 4, '예수 예수', '어노인팅', 'G', 'https://youtu.be/C2iSLs3wG64'),
    ('2026-04-26'::date, 1, '사랑은 여기 있으니', '제이어스', null, 'https://youtu.be/s2H4HphHp24'),
    ('2026-04-26'::date, 2, '놀라운 주의 사랑', '어노인팅', null, 'https://youtu.be/hJb_FoUKg7w'),
    ('2026-04-26'::date, 3, '그 사랑 감사해', '어노인팅', null, 'https://youtu.be/SXApTOhxGbo'),
    ('2026-04-26'::date, 4, '그 사랑', '마커스', null, 'https://youtu.be/_NAzXDrSJGI'),
    ('2026-05-10'::date, 1, '온 땅의 주인', '마커스', null, 'https://youtu.be/To9WjSWeDB0'),
    ('2026-05-10'::date, 2, '주와 함께 걸어가네', '팀룩워십', null, 'https://youtu.be/H56xVRKQ2Ag'),
    ('2026-05-10'::date, 3, '하늘 위에 주님밖에', '제이어스', null, 'https://youtu.be/tw81eyMIlXQ'),
    ('2026-05-10'::date, 4, '주님의 선하심', '기프티드', null, 'https://youtu.be/yO_ihc043yE'),
    ('2026-05-17'::date, 1, '주님은 산 같아서', '마커스', null, 'https://youtu.be/MPTY8S144-U'),
    ('2026-05-17'::date, 2, '하늘 위에 주님밖에', '제이어스', null, 'https://youtu.be/tw81eyMIlXQ'),
    ('2026-05-17'::date, 3, '주님의 사랑', '마커스', null, 'https://youtu.be/TkFrjw0y_7I'),
    ('2026-05-17'::date, 4, '나 무엇과도 주님을 바꾸지 않으리', '마커스', null, 'https://youtu.be/w9dXNFFYr3k'),
    ('2026-05-24'::date, 1, '주께 가까이', '어노인팅', null, 'https://youtu.be/PXo_-_BaY_E'),
    ('2026-05-24'::date, 2, '한나의 노래', '마커스', null, 'https://youtu.be/P7pGWTD8Wvc'),
    ('2026-05-24'::date, 3, '희망의 노래', '어노인팅', null, 'https://youtu.be/FNFUvrAO3VQ'),
    ('2026-05-24'::date, 4, '주님 무어라 말할까요', '아가파오', null, 'https://youtu.be/H9ZNXLhnI7M'),
    ('2026-06-14'::date, 1, '주님을 보게 하소서', '마커스', null, 'https://youtu.be/g9CFZlxdSEM'),
    ('2026-06-14'::date, 2, '주 안에서 기뻐해', '어노인팅', null, 'https://youtu.be/q4KeLEWTE0A'),
    ('2026-06-14'::date, 3, '은혜로다', '제이어스', null, 'https://youtu.be/MqnCa4yw8os'),
    ('2026-06-14'::date, 4, '예수 예수', '어노인팅', null, 'https://youtu.be/C2iSLs3wG64'),
    ('2026-06-21'::date, 1, '그 사랑', '마커스', null, 'https://youtu.be/_NAzXDrSJGI'),
    ('2026-06-21'::date, 2, '예수 열방의 소망', '어노인팅', null, 'https://youtu.be/aCAyftWOCzw'),
    ('2026-06-21'::date, 3, '주님의 사랑', '마커스', null, 'https://youtu.be/TkFrjw0y_7I'),
    ('2026-06-21'::date, 4, '주님을 보게 하소서', '마커스', null, 'https://youtu.be/g9CFZlxdSEM'),
    ('2026-06-28'::date, 1, '나의 안에 거하라', '어노인팅', null, 'https://youtu.be/uMpKif42CJs'),
    ('2026-06-28'::date, 2, '놀라우신 은혜', '아이자야씩스티원', null, 'https://youtu.be/z6gRBUjfKpk'),
    ('2026-06-28'::date, 3, '예수 따라가며', '예수전도단', null, 'https://youtu.be/iA54bv_cnbc'),
    ('2026-06-28'::date, 4, '주가 보이신 생명의 길', '마커스', null, 'https://youtu.be/QaNnu-fqoKo'),
    ('2026-07-19'::date, 1, '그 사랑', '마커스', null, 'https://youtu.be/_NAzXDrSJGI'),
    ('2026-07-19'::date, 2, '이곳에서', '마커스', null, 'https://youtu.be/sIw4crTCkfc'),
    ('2026-07-19'::date, 3, '새 힘 얻으리', '마커스', null, 'https://youtu.be/tFo4XWd10to'),
    ('2026-07-19'::date, 4, '주께 가까이', '어노인팅', null, 'https://youtu.be/PXo_-_BaY_E'),
    ('2026-07-26'::date, 1, '주의 사랑을 주의 선하심을', '아이자야씩스티원', null, 'https://youtu.be/T8NspjZNctA'),
    ('2026-07-26'::date, 2, '주를 앙모하는 자', '어노인팅', null, 'https://youtu.be/xguCMubWLqk'),
    ('2026-07-26'::date, 3, '주님 한 분 만으로', '어노인팅', null, 'https://youtu.be/cfbnY5v_6NI'),
    ('2026-07-26'::date, 4, '삶의 예배', '아이자야씩스티원', null, 'https://youtu.be/wkDxATaHVi0'),
    ('2026-08-02'::date, 1, '주의 사랑을 주의 선하심을', '아이자야씩스티원', null, 'https://youtu.be/T8NspjZNctA'),
    ('2026-08-02'::date, 2, '주를 앙모하는 자', '어노인팅', null, 'https://youtu.be/xguCMubWLqk'),
    ('2026-08-02'::date, 3, '주님 한 분 만으로', '어노인팅', null, 'https://youtu.be/cfbnY5v_6NI'),
    ('2026-08-02'::date, 4, '삶의 예배', '아이자야씩스티원', null, 'https://youtu.be/wkDxATaHVi0'),
    ('2026-08-09'::date, 1, '나의 가는 길 + 부르신 곳에서', '아이자야씩스티원', null, 'https://youtu.be/H7A39tM-crA'),
    ('2026-08-09'::date, 2, '주님의 마음 있는 곳', '아이자야씩스티원', null, 'https://youtu.be/k8qloQzenSo'),
    ('2026-08-09'::date, 3, '주를 찾는 모든 자들이', '팀룩워십', null, 'https://youtu.be/OyPlxLePdDc'),
    ('2026-08-09'::date, 4, '주님 큰 영광 받으소서 | 내가 소망하는 아버지 나라', '아이자야씩스티원', null, 'https://youtu.be/4buUHFAzH_Y'),
    ('2026-08-23'::date, 1, '주 예수보다 더 귀한 것은 없네', '아이자야씩스티원', null, 'https://youtu.be/O66SLvLJWNY'),
    ('2026-08-23'::date, 2, '해 뜨는 데부터+손을 높이 들고+기뻐하며 왕께', '어노인팅', null, 'https://youtu.be/qysmKwGBXEg'),
    ('2026-08-23'::date, 3, '모든 열방 주 볼 때 까지 + 물이 바다 덮음같이', '아이자야씩스티원', null, 'https://youtu.be/TWJ8u4hdJ0M'),
    ('2026-09-06'::date, 1, '주 예수보다 더 귀한 것은 없네', '아이자야씩스티원', null, 'https://youtu.be/O66SLvLJWNY'),
    ('2026-09-06'::date, 2, '주님 한 분 만으로', '어노인팅', null, 'https://youtu.be/cfbnY5v_6NI'),
    ('2026-09-06'::date, 3, '새 힘 얻으리', '마커스', null, 'https://youtu.be/tFo4XWd10to'),
    ('2026-09-06'::date, 4, '모든 열방 주 볼 때 까지 + 물이 바다 덮음같이', '아이자야씩스티원', null, 'https://youtu.be/TWJ8u4hdJ0M'),
    ('2026-09-13'::date, 1, '나 무엇과도 주님을', '아이자야씩스티원', null, 'https://youtu.be/I30_6BzjAZ4'),
    ('2026-09-13'::date, 2, '내 맘에 눈을 여소서', '위러브', null, 'https://youtu.be/PR8gPrG1Hjg'),
    ('2026-09-13'::date, 3, '주와 함께 걸어가네', '팀룩워십', null, 'https://youtu.be/ApHcXxQPSC4'),
    ('2026-09-13'::date, 4, '주님 마음 내게 주소서', '마커스', null, 'https://youtu.be/mrjRlnrhoYs'),
    ('2026-09-20'::date, 1, '주님을 보게 하소서', '마커스', null, 'https://youtu.be/g9CFZlxdSEM'),
    ('2026-09-20'::date, 2, '예수 열방의 소망', '어노인팅', null, 'https://youtu.be/aCAyftWOCzw'),
    ('2026-09-20'::date, 3, '주 이름 찬양', '마커스', null, 'https://youtu.be/RW92Y4y8qps'),
    ('2026-09-20'::date, 4, '주께 가까이', '어노인팅', null, 'https://youtu.be/PXo_-_BaY_E'),
    ('2026-10-11'::date, 1, '빛 되신 주', '어노인팅', null, 'https://youtu.be/uGkQimNYVC8'),
    ('2026-10-11'::date, 2, '주의 이름 높이며', '제이어스', null, 'https://youtu.be/Q377AqjOiI8'),
    ('2026-10-11'::date, 3, '만유의 주재', '아이자야씩스티원', null, 'https://youtu.be/NnWypK2MP2I'),
    ('2026-10-11'::date, 4, '온 땅의 주인 + 사랑한다 말하시네', '어노인팅', null, 'https://youtu.be/4IsTIbAa4fQ'),
    ('2026-10-25'::date, 1, '주께 가까이', '어노인팅', null, 'https://youtu.be/PXo_-_BaY_E'),
    ('2026-10-25'::date, 2, '주의 음성을 내가 들으니', '아이자야씩스티원', null, 'https://youtu.be/aqgclvi4SuQ'),
    ('2026-10-25'::date, 3, '주 하나님 지으신 모든 세계', '아이자야씩스티원', null, 'https://youtu.be/yklUCD-3C5k'),
    ('2026-10-25'::date, 4, '그가 오신 이유', '마커스', null, 'https://youtu.be/6MCaECq6Czg'),
    ('2026-11-08'::date, 1, '정결한 마음 주시옵소서', '청춘찬양단', null, 'https://youtu.be/mJgkb_iSdnU'),
    ('2026-11-08'::date, 2, '새 힘 얻으리', '마커스', null, 'https://youtu.be/JMJyNvzMyDE'),
    ('2026-11-08'::date, 3, '지금은 엘리야 때 처럼', '아이자야씩스티원', null, 'https://youtu.be/1DL10X7FqR0'),
    ('2026-11-08'::date, 4, '마음의 예배 + 내 삶의 이유라', '아이자야씩스티원', null, 'https://youtu.be/PV3LJu68nwk'),
    ('2026-11-15'::date, 1, '예배합니다', '어노인팅', null, 'https://youtu.be/3tS9GKBdqvU'),
    ('2026-11-15'::date, 2, '슬픈 마음 있는사람', '어노인팅', null, 'https://youtu.be/ga21eArh-xo'),
    ('2026-11-15'::date, 3, '내 모습 이대로', '제이어스', null, 'https://youtu.be/FV5nMb93UwY'),
    ('2026-11-15'::date, 4, '주 품에', '어노인팅', null, 'https://youtu.be/RZoKPqDvGv4'),
    ('2026-11-22'::date, 1, '주께 가오니', '청춘찬양단', null, 'https://youtu.be/MfeFmYXatcI'),
    ('2026-11-22'::date, 2, '이곳에서', '마커스', null, 'https://youtu.be/WEEiNjxt4bw'),
    ('2026-11-22'::date, 3, '내 평생에 가는 길 + 주 이름 찬양해', '아이자야씩스티원', null, 'https://youtu.be/Cc4hghp6icQ'),
    ('2026-11-22'::date, 4, '모든 상황 속에서', '어노인팅', null, 'https://youtu.be/sjrMa3CNxFs'),
    ('2026-12-06'::date, 1, '주께 가오니', '청춘찬양단', null, 'https://youtu.be/MfeFmYXatcI'),
    ('2026-12-06'::date, 2, '주님 한 분 만으로', '어노인팅', null, 'https://youtu.be/cfbnY5v_6NI'),
    ('2026-12-06'::date, 3, '날 향한 계획', '마커스', null, 'https://youtu.be/Ie4t5vvIu_k'),
    ('2026-12-06'::date, 4, '모든 상황 속에서', '어노인팅', null, 'https://youtu.be/sjrMa3CNxFs'),
    ('2026-12-13'::date, 1, '나를 세상의 빛으로', '제이어스', null, 'https://youtu.be/4yEf0DCmObU'),
    ('2026-12-13'::date, 2, '어둔 날 다 지나고', '위러브', null, 'https://youtu.be/EqDL2-OW1Z4'),
    ('2026-12-13'::date, 3, '그가 오신 이유', '마커스', null, 'https://youtu.be/6MCaECq6Czg')
) as v(date, position, title, artist, song_key, youtube_url)
join public.worship_contis c on c.date = v.date
on conflict (conti_id, position) do nothing;
