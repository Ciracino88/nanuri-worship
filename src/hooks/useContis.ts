import { useQuery } from "@tanstack/react-query";
import { supabase } from "../lib/supabase";
import type { Conti, ContiSong } from "../types/conti";

type Row = Omit<Conti, "songs"> & { worship_conti_songs: ContiSong[] | null };

async function fetchContis(): Promise<Conti[]> {
  const { data, error } = await supabase
    .from("worship_contis")
    .select("id, date, leader_name, topic, worship_conti_songs(id, position, title, artist, song_key, youtube_url)")
    .order("date", { ascending: false });
  if (error) throw error;

  return ((data ?? []) as Row[]).map(({ worship_conti_songs, ...conti }) => ({
    ...conti,
    songs: [...(worship_conti_songs ?? [])].sort((a, b) => a.position - b.position),
  }));
}

/** 지난 콘티 전체(최신 날짜 먼저). 140행 남짓이라 한 번에 읽고 집계·필터는 클라이언트에서 한다. */
export function useContis() {
  return useQuery({
    queryKey: ["contis"],
    queryFn: fetchContis,
    staleTime: 1000 * 60 * 10,
  });
}
