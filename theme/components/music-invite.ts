// The page can ask for the music: while its invitation is on screen, the
// music button bounces (unless the music is already playing). The inviting
// element dispatches this on `window`; <music-player> listens.
export const MUSIC_INVITE_EVENT = 'music-invite';

export interface MusicInviteDetail {
  /** Whether the invitation is on screen. */
  showing: boolean;
}

export function announceMusicInvite(showing: boolean) {
  window.dispatchEvent(new CustomEvent<MusicInviteDetail>(MUSIC_INVITE_EVENT, { detail: { showing } }));
}

declare global {
  interface WindowEventMap {
    [MUSIC_INVITE_EVENT]: CustomEvent<MusicInviteDetail>;
  }
}
