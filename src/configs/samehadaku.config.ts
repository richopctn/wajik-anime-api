interface ISamehadakuConfig extends IAnimeConfig {
  animeListPath: string;
  ongoingPath: string;
  completedPath: string;
  schedulePath: string;
  genreListPath: string;
}

const samehadakuConfig: ISamehadakuConfig = {
  baseUrl: "https://samehadaku.video",
  animeListPath: "/anime-list-d2svk4i",
  ongoingPath: "/ongoing-brs4kyi",
  completedPath: "/completed-qezubv8",
  schedulePath: "/jadwal-m93z5cs",
  genreListPath: "/genre-list-yg95tsy",
};

export default samehadakuConfig;
