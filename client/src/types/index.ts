export interface Category {
  id: number;
  name: string;
  description: string;
  created_at: string;
}

export interface ImageInfo {
  id: number;
  title: string;
  filename: string;
  original_name: string;
  category_id: number | null;
  url: string;
  width: number;
  height: number;
  created_at: string;
  category_name?: string;
}

export interface Topic {
  id: number;
  title: string;
  question_text: string;
  image_count: number;
  vote_count: number;
  created_at: string;
}

export interface VotePayload {
  left_image_id: number;
  right_image_id: number;
  result: 'left' | 'right' | 'both';
  topic_id?: number;
  session_id: string;
}

export interface ImageStats {
  id: number;
  title: string;
  filename: string;
  url: string;
  category_name: string;
  left_wins: number;
  right_wins: number;
  both_count: number;
  total_votes: number;
  fit_count?: number;
}

export interface OverviewStats {
  imageCount: number;
  voteCount: number;
  categoryCount: number;
  topicCount: number;
  trends: { date: string; count: number }[];
}

export interface AdminImage {
  id: number;
  title: string;
  filename: string;
  url: string;
  category_id: number;
  category_name: string;
  vote_count: number;
  created_at: string;
}
