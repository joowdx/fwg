export type PostStatus = 'draft' | 'published';

export type PostSummary = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  cover: string | null;
  status: PostStatus;
  publishedAt: string | null;
  updatedAt: string;
  authorName: string | null;
};

export type Post = Omit<PostSummary, 'authorName'> & { body: string; coverAlt: string | null };
