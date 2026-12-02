export interface PrivatePhotoItem {
  id: string;
  filename: string;
  mediaUrl: string;
  width: number | null;
  height: number | null;
  aspectRatio: number | null;
  aspectLabel: string | null;
}

export interface HeartSongItem {
  id: string;
  title: string;
  artist: string;
  audioFilename: string;
  audioUrl: string;
  artworkFilename: string | null;
  artworkUrl: string | null;
  createdAt: string;
}

export interface HeartPlaylistItem {
  id: string;
  name: string;
  songIds: string[];
}

export interface HeartGalleryMetaState {
  configured: boolean;
  envControlled: boolean;
  sessionTtlMinutes: number;
  rahatBirthdayDate: string;
  nasifaBirthdayDate: string;
}
