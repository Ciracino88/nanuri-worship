/** 주일 하나의 콘티(그날 부른 곡 목록). 테이블: worship_contis + worship_conti_songs. */
export interface ContiSong {
  id: string;
  position: number;
  title: string;
  artist: string | null;
  song_key: string | null;
  youtube_url: string | null;
}

export interface Conti {
  id: string;
  /** YYYY-MM-DD, 주일 날짜 */
  date: string;
  /** 콘티를 올린 인도자 이름(계정과 연결돼 있지 않다) */
  leader_name: string | null;
  topic: string | null;
  songs: ContiSong[];
}
