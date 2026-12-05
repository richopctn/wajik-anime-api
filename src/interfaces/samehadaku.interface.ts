export interface IShCard {
  title: string;
  slug: string;
  url: string;
  poster: string;
  episode: string;
  type: string;
  status: string;
  rating: string;
}

export interface IShEpisodeCard {
  title: string;
  seriesName: string;
  slug: string;
  url: string;
  poster: string;
  episode: string;
  releasedOn: string;
}

export interface IShGenre {
  title: string;
  slug: string;
  url: string;
}

export interface IShHome {
  topAiring: IShCard[];
  latestEpisodes: IShEpisodeCard[];
  movieList: IShCard[];
  genreList: IShGenre[];
}

export interface IShInfoItem {
  label: string;
  value: string;
}

export interface IShEpisodeItem {
  title: string;
  episode: string;
  url: string;
  releasedOn: string;
}

export interface IShDetails {
  title: string;
  slug: string;
  url: string;
  poster: string;
  rating: string;
  status: string;
  synopsis: string[];
  genreList: string[];
  infoList: IShInfoItem[];
  episodeList: IShEpisodeItem[];
  latestEpisode: IShEpisodeItem | null;
}

export interface IShServer {
  title: string;
  url: string;
}

export interface IShEpisodeDetails {
  title: string;
  episodeNumber: string;
  seriesName: string;
  seriesSlug: string;
  seriesHref: string;
  poster: string;
  releasedOn: string;
  streamingUrl: string;
  serverList: IShServer[];
  hasPrevEpisode: boolean;
  prevEpisode: IUrl | null;
  hasNextEpisode: boolean;
  nextEpisode: IUrl | null;
  relatedList: IShEpisodeItem[];
}

export interface IShScheduleCard {
  title: string;
  slug: string;
  url: string;
  poster: string;
  episode: string;
  time: string;
}

export interface IShScheduleDay {
  day: string;
  animeList: IShScheduleCard[];
}

export interface IShSchedule {
  scheduleList: IShScheduleDay[];
}
