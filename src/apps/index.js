import Code from "./Code";
import Finder from "./Finder";
import Messages from "./Messages";
import Notes from "./Notes";
import Photos from "./Photos";
import Preview from "./Preview";
import Safari from "./Safari";
import Settings from "./Settings";
import Snake from "./Snake";
import Terminal from "./Terminal";
import { AboutSite, Trash } from "./Small";
import { Search, Spotify, Videos } from "./Web";
import Memory from "./games/Memory";
import TicTacToe from "./games/TicTacToe";
import Bricks from "./games/Bricks";
import AppStore from "./AppStore";
import { STORE_COMPONENTS } from "./store";

/** Which React component draws each app's window (names and sizes live in meta.js). */
export const APP_COMPONENTS = {
  finder: Finder,
  notes: Notes,
  photos: Photos,
  messages: Messages,
  preview: Preview,
  safari: Safari,
  search: Search,
  videos: Videos,
  spotify: Spotify,
  code: Code,
  terminal: Terminal,
  snake: Snake,
  memory: Memory,
  tictactoe: TicTacToe,
  bricks: Bricks,
  settings: Settings,
  trash: Trash,
  about: AboutSite,
  appstore: AppStore,
  ...STORE_COMPONENTS,
};
