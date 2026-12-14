export type Site = {
  site_title: string;
  site_tagline: string;
  poet_kunya: string;
  poet_name: string;
  poet_short: string;
  poet_birth: string;
  poet_study: string;
  travels: string;
  hero_verse: string;
  about: string;
  footer_note: string;
  comments_enabled: string;
  comments_moderation: string;
};

export type PoemSummary = {
  id: number;
  title: string;
  body: string;
  form: 'amudi' | 'free';
  meter: string | null;
  rhyme?: string | null;
  theme: string | null;
  written_at: string | null;
  place: string | null;
  views: number;
  likes: number;
  comments: number;
};

export type Comment = { id: number; name: string; body: string; created_at: string };

export type Poem = PoemSummary & {
  intro: string | null;
  liked: boolean;
  comment_list: Comment[];
  prev: { id: number; title: string } | null;
  next: { id: number; title: string } | null;
};

export type AdminPoem = PoemSummary & {
  intro: string | null;
  status: 'published' | 'draft';
  sort: number;
  created_at: string;
  updated_at: string;
};
