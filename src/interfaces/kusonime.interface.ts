export interface IKuPoster {
  poster: string;
  posterOriginal: string;
}

export interface IKuPostListItem {
  title: string;
  slug: string;
  url: string;
  poster: string;
  featuredMedia: number | null;
  type: string | null;
  date: string | null;
  excerpt: string;
}

export interface IKuInfoItem {
  label: string;
  value: string;
  linkList: IUrl[];
}

export interface IKuBatchRow {
  label: string;
  linkList: IUrl[];
}

export interface IKuBatchGroup {
  title: string;
  rowList: IKuBatchRow[];
}

export interface IKuDetails {
  title: string;
  slug: string;
  url: string;
  poster: string;
  posterOriginal: string;
  postedAt: string | null;
  views: string | null;
  infoList: IKuInfoItem[];
  genreList: string[];
  synopsis: string[];
  batchList: IKuBatchGroup[];
}
