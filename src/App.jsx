import React, { createContext, useContext, useMemo, useReducer, useEffect } from "react";
import { BrowserRouter, Routes, Route, NavLink, useNavigate, useLocation } from "react-router-dom";
import { Play, Pause, Heart, HeartOff, Home, Compass, Search, Library, Clock, ListMusic, User, LogIn, LogOut, Music2, Plus, SkipBack, SkipForward, Volume2 } from "lucide-react";

/******************************
 * UTILIDADES
 ******************************/
function classNames(...xs) { return xs.filter(Boolean).join(" "); }

function useLocalStorage(key, initialValue) {
  const [state, dispatch] = React.useReducer((_, action) => action, initialValue);
  useEffect(() => {
    const raw = localStorage.getItem(key);
    if (raw != null) dispatch(JSON.parse(raw));
  }, [key]);
  useEffect(() => {
    if (state !== initialValue) localStorage.setItem(key, JSON.stringify(state));
  }, [key, state, initialValue]);
  return [state, (v) => dispatch(v)];
}

/******************************
 * DATOS DE PRUEBA
 ******************************/
const demoTracks = [
  { id: "1", title: "Lover Is A Day", artist: "Antoinette Schultz", duration: 210, cover: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?q=80&w=800&auto=format&fit=crop", audio: "" },
  { id: "2", title: "Pine & Ginger", artist: "Alex Ewanga", duration: 189, cover: "https://images.unsplash.com/photo-1511379938547-c1f69419868d?q=80&w=800&auto=format&fit=crop", audio: "" },
  { id: "3", title: "Beethoven – Moonlight Sonata", artist: "Kendra Roob", duration: 365, cover: "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?q=80&w=800&auto=format&fit=crop", audio: "" },
  { id: "4", title: "Holy Void", artist: "ced", duration: 396, cover: "https://images.unsplash.com/photo-1450849608880-6f787542c88a?q=80&w=800&auto=format&fit=crop", audio: "" },
  { id: "5", title: "Easy To Love You", artist: "Alex Ewanga", duration: 200, cover: "https://images.unsplash.com/photo-1506157786151-b8491531f063?q=80&w=800&auto=format&fit=crop", audio: "" },
  { id: "6", title: "All Of Me", artist: "Bradley Murphy", duration: 256, cover: "https://images.unsplash.com/photo-1483412033650-1015ddeb83d1?q=80&w=800&auto=format&fit=crop", audio: "" },
];

const demoArtists = [
  { id: "a1", name: "Alex Ewanga", avatar: "https://images.unsplash.com/photo-1519345182560-3f2917c472ef?q=80&w=800&auto=format&fit=crop" },
  { id: "a2", name: "Kendra Roob", avatar: "https://images.unsplash.com/photo-1547425260-76bcadfb4f2c?q=80&w=800&auto=format&fit=crop" },
  { id: "a3", name: "Antoinette Schultz", avatar: "https://images.unsplash.com/photo-1527980965255-d3b416303d12?q=80&w=800&auto=format&fit=crop" },
];

/******************************
 * ESTADO GLOBAL DEL REPRODUCTOR
 ******************************/
const PlayerContext = createContext(null);

const initialState = {
  current: null,         // track
  queue: demoTracks,     // cola de reproducción
  isPlaying: false,
  favorites: {},
  history: [],
  volume: 0.8,
};

function reducer(state, action) {
  switch (action.type) {
    case "PLAY": {
      return { ...state, current: action.track, isPlaying: true, history: [action.track.id, ...state.history.filter(id => id !== action.track.id)].slice(0, 50) };
    }
    case "TOGGLE_PLAY": {
      return { ...state, isPlaying: !state.isPlaying };
    }
    case "NEXT": {
      const idx = state.queue.findIndex(t => t.id === state.current?.id);
      const next = state.queue[(idx + 1) % state.queue.length];
      return { ...state, current: next, isPlaying: true, history: [next.id, ...state.history.filter(id => id !== next.id)].slice(0, 50) };
    }
    case "PREV": {
      const idx = state.queue.findIndex(t => t.id === state.current?.id);
      const prev = state.queue[(idx - 1 + state.queue.length) % state.queue.length];
      return { ...state, current: prev, isPlaying: true, history: [prev.id, ...state.history.filter(id => id !== prev.id)].slice(0, 50) };
    }
    case "TOGGLE_FAVORITE": {
      const favs = { ...state.favorites };
      favs[action.id] = !favs[action.id];
      return { ...state, favorites: favs };
    }
    case "SET_VOLUME": {
      return { ...state, volume: action.value };
    }
    case "SET_QUEUE": {
      return { ...state, queue: action.queue };
    }
    default:
      return state;
  }
}

function PlayerProvider({ children }) {
  const [persisted, setPersisted] = useLocalStorage("musicapp_state", initialState);
  const [state, dispatch] = useReducer(reducer, persisted || initialState);
  useEffect(() => setPersisted(state), [state, setPersisted]);

  const api = useMemo(() => ({
    state,
    play: (track) => dispatch({ type: "PLAY", track }),
    toggle: () => dispatch({ type: "TOGGLE_PLAY" }),
    next: () => dispatch({ type: "NEXT" }),
    prev: () => dispatch({ type: "PREV" }),
    toggleFavorite: (id) => dispatch({ type: "TOGGLE_FAVORITE", id }),
    setVolume: (value) => dispatch({ type: "SET_VOLUME", value }),
    setQueue: (queue) => dispatch({ type: "SET_QUEUE", queue }),
  }), [state]);

  return <PlayerContext.Provider value={api}>{children}</PlayerContext.Provider>;
}

function usePlayer() {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error("usePlayer must be used within PlayerProvider");
  return ctx;
}

/******************************
 * LAYOUT
 ******************************/
function AppShell({ children }) {
  return (
    <div className="min-h-screen bg-neutral-900 text-neutral-100 grid grid-rows-[auto,1fr,auto]">
      <Topbar />
      <div className="grid md:grid-cols-[240px,1fr] gap-6 px-4 md:px-8 pb-24 md:pb-6">
        <Sidebar />
        <main className="w-full">{children}</main>
      </div>
      <NowPlayingBar />
    </div>
  );
}

function Topbar() {
  const navigate = useNavigate();
  const location = useLocation();
  return (
    <header className="sticky top-0 z-20 backdrop-blur supports-[backdrop-filter]:bg-neutral-900/60 bg-neutral-900/95 border-b border-neutral-800">
      <div className="mx-auto flex items-center gap-3 px-4 md:px-8 py-3">
        <button onClick={() => navigate("/")} className="flex items-center gap-2 font-semibold">
          <Music2 className="h-6 w-6" /> <span className="hidden sm:inline">Music App</span>
        </button>
        <div className="flex-1" />
        <div className="relative w-full max-w-md hidden sm:block">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
          <input placeholder="Search songs, artists..." className="w-full rounded-xl bg-neutral-800/60 border border-neutral-700 pl-9 pr-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500" />
        </div>
        <NavLink to="/login" className={({isActive})=>classNames("px-3 py-1.5 rounded-lg border border-neutral-700 hover:bg-neutral-800", isActive && "bg-neutral-800")}>Login</NavLink>
        <NavLink to="/signup" className={({isActive})=>classNames("px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500", isActive && "ring-2 ring-indigo-400")}>Sign Up</NavLink>
      </div>
    </header>
  );
}

function Sidebar() {
  const link = ({ to, icon: Icon, label }) => (
    <NavLink to={to} end className={({ isActive }) => classNames(
      "flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-neutral-800/70",
      isActive ? "bg-neutral-800 text-white" : "text-neutral-300"
    )}>
      <Icon className="h-5 w-5" /> <span className="hidden md:inline">{label}</span>
    </NavLink>
  );
  return (
    <aside className="hidden md:flex md:flex-col gap-1 sticky top-[64px] self-start h-[calc(100dvh-64px-88px)] overflow-y-auto p-2 border-r border-neutral-800">
      {link({ to: "/", icon: Home, label: "Discover" })}
      {link({ to: "/browse", icon: Compass, label: "Browse" })}
      {link({ to: "/artists", icon: User, label: "Artists" })}
      <div className="mt-4 text-xs uppercase tracking-wider text-neutral-400 px-3">Your Music</div>
      {link({ to: "/favorites", icon: Heart, label: "Favorites" })}
      {link({ to: "/history", icon: Clock, label: "History" })}
      {link({ to: "/playlists", icon: ListMusic, label: "Playlists" })}
    </aside>
  );
}

/******************************
 * COMPONENTES UI
 ******************************/
function Section({ title, children, to }) {
  return (
    <section className="mb-8">
      <div className="flex items-end justify-between mb-3">
        <h2 className="text-xl font-semibold">{title}</h2>
        {to && <NavLink to={to} className="text-sm text-neutral-400 hover:text-white">See all</NavLink>}
      </div>
      {children}
    </section>
  );
}

function Card({ item, onPlay, liked, onToggleLike }) {
  return (
    <div className="group relative rounded-xl bg-neutral-800/40 border border-neutral-800 overflow-hidden hover:bg-neutral-800/70 transition">
      <img src={item.cover || item.avatar} alt={item.title || item.name} className="aspect-square object-cover w-full" />
      <div className="p-3">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate font-medium">{item.title || item.name}</p>
            {item.artist && <p className="truncate text-sm text-neutral-400">{item.artist}</p>}
          </div>
          {onToggleLike && (
            <button onClick={onToggleLike} className="p-2 rounded-full hover:bg-neutral-700" aria-label="like">
              {liked ? <Heart className="h-5 w-5 fill-current" /> : <HeartOff className="h-5 w-5" />}
            </button>
          )}
        </div>
        {onPlay && (
          <button onClick={onPlay} className="mt-3 w-full flex items-center justify-center gap-2 rounded-lg bg-white/90 text-neutral-900 py-2 font-medium hover:bg-white">
            <Play className="h-4 w-4" /> Play
          </button>
        )}
      </div>
    </div>
  );
}

function Grid({ children }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
      {children}
    </div>
  );
}

/******************************
 * PÁGINAS
 ******************************/
function DiscoverPage() {
  const { state, play, toggleFavorite } = usePlayer();
  return (
    <div className="pt-6">
      <Section title="Recommended for you" to="/browse">
        <Grid>
          {demoTracks.map(t => (
            <Card key={t.id} item={t} onPlay={() => play(t)} liked={!!state.favorites[t.id]} onToggleLike={() => toggleFavorite(t.id)} />
          ))}
        </Grid>
      </Section>
      <Section title="Trending artists" to="/artists">
        <Grid>
          {demoArtists.map(a => (
            <Card key={a.id} item={a} />
          ))}
        </Grid>
      </Section>
    </div>
  );
}

function BrowsePage() {
  const { play, state } = usePlayer();
  const [query, setQuery] = React.useState("");
  const filtered = demoTracks.filter(t => `${t.title} ${t.artist}`.toLowerCase().includes(query.toLowerCase()));
  return (
    <div className="pt-6">
      <div className="mb-4">
        <div className="flex items-center gap-2">
          <Search className="h-4 w-4 text-neutral-400" />
          <input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search tracks..." className="w-full max-w-md rounded-lg bg-neutral-800/60 border border-neutral-700 px-3 py-2 outline-none" />
        </div>
      </div>
      <Grid>
        {filtered.map(t => (
          <Card key={t.id} item={t} onPlay={() => play(t)} liked={!!state.favorites[t.id]} />
        ))}
      </Grid>
    </div>
  );
}

function ArtistsPage() {
  return (
    <div className="pt-6">
      <Grid>
        {demoArtists.map(a => <Card key={a.id} item={a} />)}
      </Grid>
    </div>
  );
}

function FavoritesPage() {
  const { state, play, toggleFavorite } = usePlayer();
  const favTracks = demoTracks.filter(t => state.favorites[t.id]);
  return (
    <div className="pt-6">
      {favTracks.length === 0 ? (
        <p className="text-neutral-400">You haven't liked any tracks yet.</p>
      ) : (
        <Grid>
          {favTracks.map(t => (
            <Card key={t.id} item={t} onPlay={() => play(t)} liked onToggleLike={() => toggleFavorite(t.id)} />
          ))}
        </Grid>
      )}
    </div>
  );
}

function HistoryPage() {
  const { state, play } = usePlayer();
  const tracks = state.history.map(id => demoTracks.find(t => t.id === id)).filter(Boolean);
  return (
    <div className="pt-6">
      {tracks.length === 0 ? (
        <p className="text-neutral-400">No listening history yet.</p>
      ) : (
        <Grid>
          {tracks.map(t => <Card key={t.id} item={t} onPlay={() => play(t)} />)}
        </Grid>
      )}
    </div>
  );
}

function PlaylistsPage() {
  return (
    <div className="pt-6">
      <div className="flex items-center gap-3 mb-4">
        <button className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3 py-2 font-medium hover:bg-indigo-500"><Plus className="h-4 w-4"/> New playlist</button>
        <span className="text-neutral-400 text-sm">(Demo estático)</span>
      </div>
      <div className="rounded-xl border border-neutral-800 p-6 bg-neutral-800/40">
        <p className="text-neutral-300">Aún no hay playlists. Próximo paso: CRUD con una API (Firebase/Supabase).</p>
      </div>
    </div>
  );
}

function AuthPage({ mode }) {
  const navigate = useNavigate();
  return (
    <div className="pt-6 max-w-md">
      <h2 className="text-2xl font-semibold mb-4">{mode === "login" ? "Login" : "Create account"}</h2>
      <div className="space-y-3">
        <input placeholder="Email" className="w-full rounded-lg bg-neutral-800/60 border border-neutral-700 px-3 py-2 outline-none"/>
        <input placeholder="Password" type="password" className="w-full rounded-lg bg-neutral-800/60 border border-neutral-700 px-3 py-2 outline-none"/>
        <button onClick={()=>navigate("/")} className="w-full rounded-lg bg-indigo-600 py-2 font-medium hover:bg-indigo-500">{mode === "login" ? "Login" : "Sign up"}</button>
      </div>
    </div>
  );
}

/******************************
 * BARRA DE REPRODUCCIÓN
 ******************************/
function NowPlayingBar() {
  const { state, toggle, next, prev, setVolume } = usePlayer();
  const track = state.current;
  return (
    <footer className="fixed bottom-0 inset-x-0 z-30 bg-neutral-950/90 border-t border-neutral-800 backdrop-blur">
      <div className="mx-auto px-4 md:px-8 py-3 flex items-center gap-4">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          {track ? (
            <>
              <img src={track.cover} alt="cover" className="h-12 w-12 rounded object-cover"/>
              <div className="min-w-0">
                <p className="truncate font-medium">{track.title}</p>
                <p className="truncate text-sm text-neutral-400">{track.artist}</p>
              </div>
            </>
          ) : (
            <div className="text-neutral-400">Nothing playing</div>
          )}
        </div>
        <div className="flex items-center gap-3">
          <button onClick={prev} className="p-2 rounded hover:bg-neutral-800" aria-label="prev"><SkipBack className="h-5 w-5"/></button>
          <button onClick={toggle} className="p-3 rounded-full bg-white text-neutral-900 hover:bg-white/90" aria-label="play/pause">{state.isPlaying ? <Pause className="h-5 w-5"/> : <Play className="h-5 w-5"/>}</button>
          <button onClick={next} className="p-2 rounded hover:bg-neutral-800" aria-label="next"><SkipForward className="h-5 w-5"/></button>
        </div>
        <div className="hidden md:flex items-center gap-2 w-56">
          <Volume2 className="h-4 w-4 text-neutral-400"/>
          <input type="range" min={0} max={1} step={0.01} value={state.volume} onChange={(e)=>setVolume(parseFloat(e.target.value))} className="w-full"/>
        </div>
      </div>
    </footer>
  );
}

/******************************
 * APLICACIÓN
 ******************************/
function RouterView() {
  return (
    <Routes>
      <Route path="/" element={<DiscoverPage/>} />
      <Route path="/browse" element={<BrowsePage/>} />
      <Route path="/artists" element={<ArtistsPage/>} />
      <Route path="/favorites" element={<FavoritesPage/>} />
      <Route path="/history" element={<HistoryPage/>} />
      <Route path="/playlists" element={<PlaylistsPage/>} />
      <Route path="/login" element={<AuthPage mode="login"/>} />
      <Route path="/signup" element={<AuthPage mode="signup"/>} />
      <Route path="*" element={<div className='pt-6'>Not found</div>} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <PlayerProvider>
        <AppShell>
          <RouterView />
        </AppShell>
      </PlayerProvider>
    </BrowserRouter>
  );
}