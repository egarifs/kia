import { useEffect, useState } from 'react';
import { Link, Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom';
import { fallbackRecipes } from './data/mpasiRecipes';
import { useAuth } from './context/AuthContext';
import { hasFirebaseConfig } from './lib/firebase';
import {
  createCareCard,
  createChecklist,
  createChecklistItem,
  createComment,
  deleteChecklist,
  deleteComment,
  fetchCareCards,
  fetchMpasiRecipe,
  fetchMpasiRecipes,
  updateCareCard,
  updateCareCardPositions,
  updateChecklistItem,
  updateComment,
} from './services/firestoreService';

const careStorageKey = 'kia-care-cards';

function Icon({ name, className = 'h-6 w-6' }) {
  const icons = {
    home: 'M3 10.8 12 3l9 7.8V21h-6v-6H9v6H3V10.8Z',
    care: 'M12 21s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.5-7 10-7 10Z',
    food: 'M7 2v9M4 2v9M10 2v9M4 11h6v11M16 2v20M16 2c3 2 4 5 4 8v2h-4',
    user: 'M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10ZM3 22a9 9 0 0 1 18 0',
    logout: 'M10 17l5-5-5-5M15 12H3M21 3v18h-8',
    arrow: 'M5 12h14M13 5l7 7-7 7',
    check: 'M20 6 9 17l-5-5',
    baby: 'M12 14a5 5 0 1 0 0-10 5 5 0 0 0 0 10ZM6 22c1-4 11-4 12 0M8 9h.01M16 9h.01',
    calendar: 'M7 2v4M17 2v4M3 9h18M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z',
    description: 'M4 5h16M4 12h10M4 19h7',
    comment: 'M21 12a8 8 0 0 1-8 8H7l-4 3v-7a8 8 0 1 1 18-4Z',
    label: 'M20 10 12 2H4v8l8 8 8-8ZM7 7h.01',
    members: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75',
    plus: 'M12 5v14M5 12h14',
    eye: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7ZM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
    grip: 'M8 6h8M8 12h8M8 18h8',
    trash: 'M3 6h18M8 6V4h8v2M6 6l1 15h10l1-15',
    close: 'M18 6 6 18M6 6l12 12',
  };

  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={icons[name]} />
    </svg>
  );
}

function Protected({ user, loading, children }) {
  if (loading) return <LoadingScreen />;
  if (!hasFirebaseConfig) return children;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function LoadingScreen() {
  return (
    <main className="phone-shell grid min-h-screen place-items-center px-6">
      <span className="loading loading-spinner loading-lg text-primary" />
    </main>
  );
}

function AppShell({ user, children }) {
  const location = useLocation();
  const authRoute = ['/login', '/register'].includes(location.pathname);

  return (
    <div className="phone-shell">
      <div className={authRoute ? '' : 'safe-bottom'}>{children}</div>
      {!authRoute && <BottomNav user={user} />}
    </div>
  );
}

function BottomNav({ user }) {
  const { pathname } = useLocation();
  const items = [
    { to: '/', label: 'Beranda', icon: 'home' },
    { to: '/care', label: 'Perawatan', icon: 'care' },
    { to: '/mpasi', label: 'MPASI', icon: 'food' },
    { to: '/account', label: 'Akun', icon: 'user' },
  ];

  return (
    <nav className="bottom-nav-shadow fixed inset-x-0 bottom-0 z-20 mx-auto grid h-20 max-w-[480px] grid-cols-4 rounded-t-[1.6rem] bg-white px-2 pb-2 pt-3">
      {items.map((item) => {
        const active = pathname === item.to || (item.to !== '/' && pathname.startsWith(item.to));
        return (
          <Link key={item.to} to={item.to} className={`grid place-items-center gap-1 text-xs font-semibold ${active ? 'text-primary' : 'text-neutral/55'}`}>
            <Icon name={item.icon} className="h-6 w-6" />
            <span>{item.label}</span>
          </Link>
        );
      })}
      {user && (
        <div className="pointer-events-none absolute left-1/2 top-[-1.35rem] grid h-14 w-14 -translate-x-1/2 place-items-center rounded-full bg-primary text-white shadow-soft ring-4 ring-white">
          <Icon name="care" className="h-7 w-7" />
        </div>
      )}
    </nav>
  );
}

function AuthPage({ mode }) {
  const navigate = useNavigate();
  const { login, register, hasFirebaseConfig: configured } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const isRegister = mode === 'register';

  async function submit(event) {
    event.preventDefault();
    setMessage('');

    if (!configured) {
      setMessage('Firebase belum dikonfigurasi. Isi semua VITE_FIREBASE_* environment variable.');
      return;
    }

    setBusy(true);
    try {
      if (isRegister) await register(email, password, name);
      else await login(email, password);
      navigate('/', { replace: true });
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-white">
      <section className="border-b-2 border-pink-200 bg-pink-50 px-6 pb-12 pt-16">
        <div className="icon-bubble mb-6 bg-pink-100 text-primary">
          <Icon name="baby" />
        </div>
        <h1 className="text-3xl font-extrabold tracking-normal text-primary">{isRegister ? 'Buat Akun KIA' : 'Masuk ke KIA'}</h1>
        <p className="mt-4 text-lg leading-relaxed text-primary/80">Pantau rutinitas sehat ibu dan anak dari satu aplikasi ringan.</p>
      </section>

      <form onSubmit={submit} className="space-y-5 px-6 py-8">
        {isRegister && (
          <label className="form-control">
            <span className="label-text mb-2 text-base font-semibold">Nama Lengkap</span>
            <input className="input input-bordered h-14 rounded-lg text-base" value={name} onChange={(event) => setName(event.target.value)} placeholder="Masukkan nama lengkap" required />
          </label>
        )}
        <label className="form-control">
          <span className="label-text mb-2 text-base font-semibold">Email</span>
          <input className="input input-bordered h-14 rounded-lg text-base" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="nama@email.com" required />
        </label>
        <label className="form-control">
          <span className="label-text mb-2 text-base font-semibold">Password</span>
          <input className="input input-bordered h-14 rounded-lg text-base" type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Minimal 6 karakter" minLength="6" required />
        </label>
        {message && <div className="alert border-primary/20 bg-pink-50 text-sm text-primary">{message}</div>}
        <button className="btn btn-primary h-14 w-full rounded-lg text-base text-white" disabled={busy}>
          {busy ? <span className="loading loading-spinner" /> : isRegister ? 'Daftar' : 'Login'}
        </button>
        <p className="text-center text-sm text-neutral/70">
          {isRegister ? 'Sudah punya akun?' : 'Belum punya akun?'}{' '}
          <Link className="font-bold text-primary" to={isRegister ? '/login' : '/register'}>
            {isRegister ? 'Login' : 'Register'}
          </Link>
        </p>
      </form>
    </main>
  );
}

function HomePage({ user }) {
  const displayName = user?.displayName || user?.email?.split('@')[0] || 'Keluarga KIA';
  const menus = [
    { to: '/care', title: 'Perawatan Bayi', desc: 'Card perawatan, deskripsi, dan checklist harian si kecil.', icon: 'care', tone: 'bg-pink-50 text-primary' },
    { to: '/mpasi', title: 'MPASI', desc: 'Inspirasi resep lengkap dengan tips dan catatan alergi.', icon: 'food', tone: 'bg-cyan-50 text-secondary' },
  ];

  return (
    <main className="px-5 py-8">
      <header className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="avatar placeholder">
            <div className="w-12 rounded-full bg-blue-100 text-primary">
              <span className="text-lg font-bold">{displayName[0]?.toUpperCase()}</span>
            </div>
          </div>
          <div>
            <p className="text-sm text-neutral/60">Halo,</p>
            <h1 className="text-xl font-extrabold">{displayName}</h1>
          </div>
        </div>
        <span className="rounded-full bg-pink-50 px-3 py-2 text-sm font-bold text-primary">KIA</span>
      </header>

      <section className="mt-8 overflow-hidden rounded-lg bg-gradient-to-r from-amber-100 via-pink-50 to-white shadow-soft">
        <div className="grid grid-cols-[1.2fr_.8fr] items-center gap-2 p-5">
          <div>
            <h2 className="text-3xl font-extrabold leading-tight text-primary">Jaga kesehatan keluarga setiap hari</h2>
            <p className="mt-3 text-sm leading-relaxed text-neutral/70">Checklist bayi dan resep MPASI tersimpan rapi di akun Anda.</p>
          </div>
          <div className="grid aspect-square place-items-center rounded-full bg-white/75 text-5xl shadow-inner">KIA</div>
        </div>
      </section>

      <section className="mt-8 grid gap-4">
        <h2 className="text-2xl font-extrabold">Menu Utama</h2>
        {menus.map((menu) => (
          <Link key={menu.to} to={menu.to} className="flex items-center gap-4 rounded-lg border border-base-300 bg-white p-4 shadow-sm transition active:scale-[0.99]">
            <div className={`icon-bubble ${menu.tone}`}>
              <Icon name={menu.icon} />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="text-lg font-extrabold">{menu.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-neutral/65">{menu.desc}</p>
            </div>
            <Icon name="arrow" className="h-5 w-5 text-primary" />
          </Link>
        ))}
      </section>
    </main>
  );
}

const sampleCareCards = [
  {
    id: 'sample-1',
    title: 'Perawatan 3-6 bulan',
    description: 'Pantau rutinitas perawatan dasar bayi hari ini.',
    position: 0,
    comments_count: 1,
    label_name: 'Bayi',
    label_color: '#d60056',
    due_date: '',
    member_count: 1,
    comments: [
      { id: 'sample-comment-1', comment: 'Pantau rutinitas ini setelah mandi pagi.', authorName: 'Keluarga KIA' },
    ],
    checklists: [
      {
        id: 'sample-list-1',
        title: 'Checklist',
        items: [
          { id: 'sample-item-1', text: 'Cek popok dan kebersihan kulit', is_checked: false, position: 0 },
          { id: 'sample-item-2', text: 'Catat jadwal menyusu', is_checked: false, position: 1 },
        ],
      },
    ],
  },
  {
    id: 'sample-2',
    title: 'Vitamin dan jadwal kontrol',
    description: '',
    position: 1,
    comments_count: 0,
    label_name: 'Kontrol',
    label_color: '#2398b8',
    due_date: '',
    member_count: 2,
    comments: [],
    checklists: [
      {
        id: 'sample-list-2',
        title: 'Checklist',
        items: [
          { id: 'sample-item-3', text: 'Siapkan buku KIA', is_checked: true, position: 0 },
          { id: 'sample-item-4', text: 'Konfirmasi jadwal posyandu', is_checked: false, position: 1 },
          { id: 'sample-item-5', text: 'Catat pertanyaan untuk bidan', is_checked: false, position: 2 },
        ],
      },
    ],
  },
];

function BabyCarePage({ user }) {
  const [cards, setCards] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [newTitle, setNewTitle] = useState('');
  const [addingCard, setAddingCard] = useState(false);
  const [draggedId, setDraggedId] = useState(null);
  const [saving, setSaving] = useState(false);
  const selectedCard = cards.find((card) => card.id === selectedId);

  useEffect(() => {
    loadCards();
  }, [user]);

  function setAndCache(nextCards) {
    setCards(nextCards);
    if (!hasFirebaseConfig) localStorage.setItem(careStorageKey, JSON.stringify(nextCards));
  }

  async function loadCards() {
    if (!hasFirebaseConfig || !user) {
      const cached = localStorage.getItem(careStorageKey);
      setCards(cached ? JSON.parse(cached) : sampleCareCards);
      return;
    }

    setCards((await fetchCareCards(user.uid)).map(normalizeCareCard));
  }

  async function createCard(event) {
    event.preventDefault();
    const title = newTitle.trim();
    if (!title) return;

    const draft = {
      id: crypto.randomUUID(),
      title,
      description: '',
      position: cards.length,
      comments_count: 0,
      label_name: '',
      label_color: '#d60056',
      due_date: '',
      member_count: 1,
      checklists: [],
    };
    setAndCache([...cards, draft]);
    setNewTitle('');
    setAddingCard(false);

    if (hasFirebaseConfig && user) {
      const data = await createCareCard(user.uid, title, draft.position);
      setCards((current) => current.map((card) => (card.id === draft.id ? normalizeCareCard(data) : card)));
    }
  }

  async function updateCard(cardId, patch) {
    const nextCards = cards.map((card) => (card.id === cardId ? { ...card, ...patch } : card));
    setAndCache(nextCards);
    if (hasFirebaseConfig) await updateCareCard(cardId, patch);
  }

  async function addChecklist(cardId) {
    const card = cards.find((item) => item.id === cardId);
    if (card?.checklists?.length) return;

    const checklist = { id: crypto.randomUUID(), title: 'Checklist', items: [] };
    updateLocalChecklist(cardId, (lists) => [...lists, checklist]);

    if (hasFirebaseConfig && user) {
      const data = await createChecklist(user.uid, cardId);
      updateLocalChecklist(cardId, () => [data]);
    }
  }

  async function removeChecklist(cardId, checklistId) {
    updateLocalChecklist(cardId, (lists) => lists.filter((list) => list.id !== checklistId));
    if (hasFirebaseConfig) await deleteChecklist(checklistId);
  }

  async function addChecklistItem(cardId, checklistId, text) {
    const trimmed = text.trim();
    if (!trimmed) return;
    const checklist = cards.find((card) => card.id === cardId)?.checklists.find((list) => list.id === checklistId);
    const item = { id: crypto.randomUUID(), text: trimmed, is_checked: false, position: checklist?.items.length || 0 };

    updateLocalChecklistItems(cardId, checklistId, (items) => [...items, item]);
    if (hasFirebaseConfig && user) {
      const data = await createChecklistItem(user.uid, cardId, checklistId, trimmed, item.position);
      updateLocalChecklistItems(cardId, checklistId, (items) => items.map((current) => (current.id === item.id ? normalizeChecklistItem(data) : current)));
    }
  }

  async function toggleChecklistItem(cardId, checklistId, itemId) {
    let nextChecked = false;
    updateLocalChecklistItems(cardId, checklistId, (items) =>
      items.map((item) => {
        if (item.id !== itemId) return item;
        nextChecked = !item.is_checked;
        return { ...item, is_checked: nextChecked };
      }),
    );
    if (hasFirebaseConfig) await updateChecklistItem(itemId, { is_checked: nextChecked });
  }

  async function addComment(cardId, comment) {
    const trimmed = comment.trim();
    if (!trimmed) return;
    const draft = { id: crypto.randomUUID(), userId: user?.uid || 'preview', cardId, comment: trimmed, authorName: user?.displayName || 'Keluarga KIA' };
    setAndCache(cards.map((card) => (card.id === cardId ? { ...card, comments: [...(card.comments || []), draft], comments_count: (card.comments || []).length + 1 } : card)));
    if (hasFirebaseConfig && user) {
      const saved = await createComment(user.uid, cardId, trimmed, user.displayName || user.email);
      setAndCache(cards.map((card) => (card.id === cardId ? { ...card, comments: [...(card.comments || []), saved], comments_count: (card.comments || []).length + 1 } : card)));
    }
  }

  async function editComment(cardId, commentId, comment) {
    setAndCache(cards.map((card) => (card.id === cardId ? { ...card, comments: (card.comments || []).map((item) => (item.id === commentId ? { ...item, comment } : item)) } : card)));
    if (hasFirebaseConfig) await updateComment(commentId, comment);
  }

  async function removeComment(cardId, commentId) {
    setAndCache(cards.map((card) => {
      if (card.id !== cardId) return card;
      const comments = (card.comments || []).filter((item) => item.id !== commentId);
      return { ...card, comments, comments_count: comments.length };
    }));
    if (hasFirebaseConfig) await deleteComment(commentId);
  }

  function updateLocalChecklist(cardId, updater) {
    setAndCache(cards.map((card) => (card.id === cardId ? { ...card, checklists: updater(card.checklists || []) } : card)));
  }

  function updateLocalChecklistItems(cardId, checklistId, updater) {
    setAndCache(
      cards.map((card) =>
        card.id === cardId
          ? {
              ...card,
              checklists: (card.checklists || []).map((list) => (list.id === checklistId ? { ...list, items: updater(list.items || []) } : list)),
            }
          : card,
      ),
    );
  }

  async function reorderCards(fromId, toId) {
    if (!fromId || !toId || fromId === toId) return;
    const fromIndex = cards.findIndex((card) => card.id === fromId);
    const toIndex = cards.findIndex((card) => card.id === toId);
    if (fromIndex < 0 || toIndex < 0) return;

    const nextCards = [...cards];
    const [moved] = nextCards.splice(fromIndex, 1);
    nextCards.splice(toIndex, 0, moved);
    const positioned = nextCards.map((card, index) => ({ ...card, position: index }));
    setAndCache(positioned);

    if (hasFirebaseConfig) {
      setSaving(true);
      await updateCareCardPositions(positioned);
      setSaving(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#eef1f5] px-4 py-6">
      <Header title="Perawatan" subtitle="Kelola card perawatan bayi dengan checklist seperti Trello." />

      <section className="mt-5 rounded-lg bg-[#e6e9ee] p-3 shadow-inner">
        <div className="grid gap-2">
          {cards.map((card) => (
            <CareCard
              key={card.id}
              card={card}
              onOpen={() => setSelectedId(card.id)}
              onDragStart={() => setDraggedId(card.id)}
              onDragOver={(event) => event.preventDefault()}
              onDrop={() => reorderCards(draggedId, card.id)}
            />
          ))}
        </div>

        {addingCard ? (
          <form onSubmit={createCard} className="mt-3 rounded-lg bg-white p-2 shadow-sm">
            <input className="input input-bordered h-11 w-full rounded-md" value={newTitle} onChange={(event) => setNewTitle(event.target.value)} autoFocus placeholder="Masukkan judul card..." />
            <div className="mt-2 flex gap-2">
              <button className="btn btn-primary btn-sm rounded-md text-white">Add card</button>
              <button className="btn btn-ghost btn-sm rounded-md" type="button" onClick={() => setAddingCard(false)}>Cancel</button>
            </div>
          </form>
        ) : (
          <button className="btn btn-ghost mt-2 w-full justify-start rounded-lg text-neutral/70" onClick={() => setAddingCard(true)}>
            <Icon name="plus" className="h-5 w-5" /> Add a card
          </button>
        )}
      </section>

      <p className="mt-3 text-center text-xs text-neutral/50">{saving ? 'Menyimpan urutan...' : hasFirebaseConfig ? 'Perubahan tersimpan ke Firebase' : 'Mode preview tersimpan di browser'}</p>

      {selectedCard && (
        <CareCardModal
          card={selectedCard}
          onClose={() => setSelectedId(null)}
          onUpdateCard={updateCard}
          onAddChecklist={addChecklist}
          onDeleteChecklist={removeChecklist}
          onAddChecklistItem={addChecklistItem}
          onToggleChecklistItem={toggleChecklistItem}
          onAddComment={addComment}
          onEditComment={editComment}
          onDeleteComment={removeComment}
        />
      )}
    </main>
  );
}

function CareCard({ card, onOpen, onDragStart, onDragOver, onDrop }) {
  const stats = getCardChecklistStats(card);
  const complete = stats.total > 0 && stats.done === stats.total;

  return (
    <article
      draggable
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      className="card cursor-grab rounded-lg border border-neutral/15 bg-white shadow-sm active:cursor-grabbing"
    >
      <button className="card-body block p-3 text-left" onClick={onOpen}>
        {card.label_name && <span className="mb-2 block h-2 w-12 rounded-full" style={{ backgroundColor: card.label_color || '#d60056' }} />}
        <h2 className="text-[15px] font-medium leading-snug text-neutral">{card.title}</h2>
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-neutral/70">
          <span className="inline-flex items-center gap-1"><Icon name="eye" className="h-4 w-4" /></span>
          {card.description && <span className="inline-flex items-center gap-1"><Icon name="description" className="h-4 w-4" /></span>}
          {card.comments_count > 0 && <span className="inline-flex items-center gap-1"><Icon name="comment" className="h-4 w-4" />{card.comments_count}</span>}
          {stats.total > 0 && (
            <span className={`badge gap-1 rounded px-2 py-3 text-xs ${complete ? 'badge-success text-white' : 'badge-ghost'}`}>
              <Icon name="check" className="h-3.5 w-3.5" /> {stats.done}/{stats.total}
            </span>
          )}
          {card.due_date && <span className="badge badge-error badge-outline gap-1 rounded"><Icon name="calendar" className="h-3.5 w-3.5" /> {formatDate(card.due_date)}</span>}
          <span className="ml-auto inline-flex items-center text-neutral/50"><Icon name="grip" className="h-4 w-4" /></span>
        </div>
      </button>
    </article>
  );
}

function CareCardModal({
  card,
  onClose,
  onUpdateCard,
  onAddChecklist,
  onDeleteChecklist,
  onAddChecklistItem,
  onToggleChecklistItem,
  onAddComment,
  onEditComment,
  onDeleteComment,
}) {
  const [title, setTitle] = useState(card.title);
  const [descriptionDraft, setDescriptionDraft] = useState(card.description || '');
  const [editingDescription, setEditingDescription] = useState(!card.description);
  const [newItemText, setNewItemText] = useState({});
  const [actionPanel, setActionPanel] = useState('');
  const [labelName, setLabelName] = useState(card.label_name || '');
  const [labelColor, setLabelColor] = useState(card.label_color || '#d60056');
  const [dueDate, setDueDate] = useState(card.due_date || '');
  const [memberCount, setMemberCount] = useState(card.member_count || 1);
  const [commentDraft, setCommentDraft] = useState('');
  const [editingCommentId, setEditingCommentId] = useState('');
  const [editingCommentText, setEditingCommentText] = useState('');

  useEffect(() => {
    setTitle(card.title);
    setDescriptionDraft(card.description || '');
    setLabelName(card.label_name || '');
    setLabelColor(card.label_color || '#d60056');
    setDueDate(card.due_date || '');
    setMemberCount(card.member_count || 1);
  }, [card.id, card.title, card.description]);

  async function saveTitle() {
    const nextTitle = title.trim() || 'Untitled card';
    setTitle(nextTitle);
    if (nextTitle !== card.title) await onUpdateCard(card.id, { title: nextTitle });
  }

  async function saveDescription() {
    await onUpdateCard(card.id, { description: descriptionDraft.trim() });
    setEditingDescription(false);
  }

  function addItem(event, checklistId) {
    event.preventDefault();
    onAddChecklistItem(card.id, checklistId, newItemText[checklistId] || '');
    setNewItemText({ ...newItemText, [checklistId]: '' });
  }

  async function submitComment(event) {
    event.preventDefault();
    await onAddComment(card.id, commentDraft);
    setCommentDraft('');
  }

  async function submitEditedComment(commentId) {
    const trimmed = editingCommentText.trim();
    if (!trimmed) return;
    await onEditComment(card.id, commentId, trimmed);
    setEditingCommentId('');
    setEditingCommentText('');
  }

  return (
    <div className="modal modal-open">
      <div className="modal-box min-h-[88vh] w-full max-w-3xl rounded-lg bg-white p-0">
        <div className="sticky top-0 z-10 flex items-start gap-3 border-b border-base-300 bg-white px-5 py-4">
          <span className="mt-3 h-4 w-4 rounded-full border-2 border-neutral/70" />
          <input
            className="input input-ghost min-w-0 flex-1 px-0 text-2xl font-extrabold leading-tight focus:bg-base-100"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            onBlur={saveTitle}
            onKeyDown={(event) => event.key === 'Enter' && event.currentTarget.blur()}
          />
          <button className="btn btn-ghost btn-sm btn-circle" onClick={onClose} aria-label="Tutup detail card">
            <Icon name="close" className="h-5 w-5" />
          </button>
        </div>

        <div className="px-5 py-5">
          <div className="flex flex-wrap gap-2">
            <button className="btn btn-sm rounded-md bg-white"><Icon name="plus" className="h-4 w-4" /> Add</button>
            <button className="btn btn-sm rounded-md bg-white" onClick={() => setActionPanel(actionPanel === 'labels' ? '' : 'labels')}><Icon name="label" className="h-4 w-4" /> Labels</button>
            <button className="btn btn-sm rounded-md bg-white" onClick={() => setActionPanel(actionPanel === 'dates' ? '' : 'dates')}><Icon name="calendar" className="h-4 w-4" /> Dates</button>
            <button className="btn btn-sm rounded-md bg-white" onClick={() => onAddChecklist(card.id)}><Icon name="check" className="h-4 w-4" /> Checklist</button>
            <button className="btn btn-sm rounded-md bg-white" onClick={() => setActionPanel(actionPanel === 'members' ? '' : 'members')}><Icon name="members" className="h-4 w-4" /> Members</button>
          </div>

          {actionPanel && (
            <section className="mt-3 rounded-lg border border-base-300 bg-base-100 p-3">
              {actionPanel === 'labels' && (
                <div className="grid gap-3 sm:grid-cols-[1fr_auto_auto]">
                  <input className="input input-bordered h-10 rounded-md" value={labelName} onChange={(event) => setLabelName(event.target.value)} placeholder="Nama label" />
                  <input className="input input-bordered h-10 w-full rounded-md sm:w-20" type="color" value={labelColor} onChange={(event) => setLabelColor(event.target.value)} aria-label="Warna label" />
                  <button className="btn btn-primary h-10 rounded-md text-white" onClick={() => onUpdateCard(card.id, { label_name: labelName.trim(), label_color: labelColor })}>Save</button>
                </div>
              )}
              {actionPanel === 'dates' && (
                <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
                  <input className="input input-bordered h-10 rounded-md" type="date" value={dueDate || ''} onChange={(event) => setDueDate(event.target.value)} />
                  <button className="btn btn-primary h-10 rounded-md text-white" onClick={() => onUpdateCard(card.id, { due_date: dueDate || null })}>Save</button>
                </div>
              )}
              {actionPanel === 'members' && (
                <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
                  <input className="input input-bordered h-10 rounded-md" type="number" min="1" value={memberCount} onChange={(event) => setMemberCount(Number(event.target.value))} />
                  <button className="btn btn-primary h-10 rounded-md text-white" onClick={() => onUpdateCard(card.id, { member_count: memberCount || 1 })}>Save</button>
                </div>
              )}
            </section>
          )}

          <section className="mt-8 grid grid-cols-[1.5rem_1fr] gap-3">
            <Icon name="description" className="mt-1 h-6 w-6 text-neutral" />
            <div>
              <h3 className="font-extrabold">Description</h3>
              {editingDescription ? (
                <div className="mt-3">
                  <textarea
                    className="textarea textarea-bordered min-h-40 w-full rounded-md focus:border-blue-600"
                    value={descriptionDraft}
                    onChange={(event) => setDescriptionDraft(event.target.value)}
                    placeholder="Add a more detailed description..."
                  />
                  <div className="mt-2 flex items-center gap-2">
                    <button className="btn btn-primary btn-sm rounded-md text-white" onClick={saveDescription}>Save</button>
                    <button className="btn btn-ghost btn-sm rounded-md" onClick={() => { setDescriptionDraft(card.description || ''); setEditingDescription(false); }}>Cancel</button>
                  </div>
                </div>
              ) : (
                <button className="mt-3 w-full rounded-md bg-base-200 p-3 text-left leading-relaxed text-neutral/75" onClick={() => setEditingDescription(true)}>
                  {card.description || 'Add a more detailed description...'}
                </button>
              )}
            </div>
          </section>

          {(card.checklists || []).map((checklist) => {
            const stats = getChecklistStats(checklist);
            return (
              <section key={checklist.id} className="mt-8 grid grid-cols-[1.5rem_1fr] gap-3">
                <Icon name="check" className="mt-1 h-6 w-6 text-neutral" />
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="font-extrabold">{checklist.title || 'Checklist'}</h3>
                    <button className="btn btn-sm rounded-md bg-white" onClick={() => onDeleteChecklist(card.id, checklist.id)}>
                      <Icon name="trash" className="h-4 w-4" /> Delete
                    </button>
                  </div>
                  <div className="mt-3 grid grid-cols-[2.5rem_1fr] items-center gap-2">
                    <span className="text-xs text-neutral/60">{stats.progress}%</span>
                    <progress className="progress progress-primary h-2 w-full" value={stats.progress} max="100" />
                  </div>
                  <p className="mt-1 text-xs text-neutral/55">{stats.done}/{stats.total} item selesai</p>

                  <div className="mt-3 grid gap-2">
                    {(checklist.items || []).map((item) => (
                      <label key={item.id} className="flex items-start gap-3 rounded-md px-1 py-2 hover:bg-base-200">
                        <input className="checkbox checkbox-sm mt-0.5 rounded" type="checkbox" checked={item.is_checked} onChange={() => onToggleChecklistItem(card.id, checklist.id, item.id)} />
                        <span className={`leading-snug ${item.is_checked ? 'text-neutral/45 line-through' : ''}`}>{item.text}</span>
                      </label>
                    ))}
                  </div>

                  <form className="mt-3 flex gap-2" onSubmit={(event) => addItem(event, checklist.id)}>
                    <input
                      className="input input-bordered h-10 min-w-0 flex-1 rounded-md"
                      value={newItemText[checklist.id] || ''}
                      onChange={(event) => setNewItemText({ ...newItemText, [checklist.id]: event.target.value })}
                      placeholder="Add an item"
                    />
                    <button className="btn btn-outline btn-sm h-10 rounded-md">Add</button>
                  </form>
                </div>
              </section>
            );
          })}

          <section className="mt-8 grid grid-cols-[1.5rem_1fr] gap-3">
            <Icon name="comment" className="mt-1 h-6 w-6 text-neutral" />
            <div>
              <h3 className="font-extrabold">Comments</h3>
              <form className="mt-3 flex gap-2" onSubmit={submitComment}>
                <input
                  className="input input-bordered h-11 min-w-0 flex-1 rounded-md"
                  value={commentDraft}
                  onChange={(event) => setCommentDraft(event.target.value)}
                  placeholder="Write a comment..."
                />
                <button className="btn btn-primary h-11 rounded-md text-white">Save</button>
              </form>

              <div className="mt-4 grid gap-3">
                {(card.comments || []).map((comment) => (
                  <article key={comment.id} className="rounded-lg border border-base-300 bg-base-100 p-3">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-sm font-bold">{comment.authorName || 'Keluarga KIA'}</p>
                      <div className="flex gap-1">
                        <button
                          className="btn btn-ghost btn-xs"
                          onClick={() => {
                            setEditingCommentId(comment.id);
                            setEditingCommentText(comment.comment);
                          }}
                        >
                          Edit
                        </button>
                        <button className="btn btn-ghost btn-xs text-error" onClick={() => onDeleteComment(card.id, comment.id)}>Delete</button>
                      </div>
                    </div>
                    {editingCommentId === comment.id ? (
                      <div className="mt-2">
                        <textarea className="textarea textarea-bordered min-h-20 w-full rounded-md" value={editingCommentText} onChange={(event) => setEditingCommentText(event.target.value)} />
                        <div className="mt-2 flex gap-2">
                          <button className="btn btn-primary btn-xs text-white" onClick={() => submitEditedComment(comment.id)}>Save</button>
                          <button className="btn btn-ghost btn-xs" onClick={() => setEditingCommentId('')}>Cancel</button>
                        </div>
                      </div>
                    ) : (
                      <p className="mt-2 text-sm leading-relaxed text-neutral/75">{comment.comment}</p>
                    )}
                  </article>
                ))}
              </div>
            </div>
          </section>
        </div>
      </div>
      <button className="modal-backdrop" onClick={onClose}>close</button>
    </div>
  );
}

function normalizeCareCard(card) {
  return {
    ...card,
    comments_count: card.comments_count || 0,
    label_name: card.label_name || '',
    label_color: card.label_color || '#d60056',
    due_date: card.due_date || '',
    member_count: card.member_count || 1,
    checklists: (card.care_checklists || card.checklists || []).map((list) => ({
      ...list,
      items: (list.care_checklist_items || list.items || []).map(normalizeChecklistItem).sort((a, b) => a.position - b.position),
    })),
  };
}

function normalizeChecklistItem(item) {
  return { ...item, is_checked: Boolean(item.is_checked), position: item.position || 0 };
}

function getCardChecklistStats(card) {
  return (card.checklists || []).reduce(
    (total, checklist) => {
      const stats = getChecklistStats(checklist);
      return { done: total.done + stats.done, total: total.total + stats.total };
    },
    { done: 0, total: 0 },
  );
}

function getChecklistStats(checklist) {
  const items = checklist.items || [];
  const total = items.length;
  const done = items.filter((item) => item.is_checked).length;
  const progress = total ? Math.round((done / total) * 100) : 0;
  return { done, total, progress };
}

function formatDate(value) {
  return new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(value));
}

function MpasiPage() {
  const [recipes, setRecipes] = useState(fallbackRecipes);

  useEffect(() => {
    async function loadRecipes() {
      if (!hasFirebaseConfig) return;
      setRecipes(await fetchMpasiRecipes(fallbackRecipes));
    }
    loadRecipes();
  }, []);

  return (
    <main className="px-5 py-7">
      <Header title="MPASI" subtitle="Resep lembut, praktis, dan ramah keluarga." />
      <section className="mt-6 grid gap-4">
        {recipes.map((recipe) => (
          <Link key={recipe.id} to={`/mpasi/${recipe.id}`} className="rounded-lg border border-base-300 bg-white p-4 shadow-sm transition active:scale-[0.99]">
            <div className="flex items-start justify-between gap-3">
              <div className="icon-bubble bg-cyan-50 text-secondary">
                <Icon name="food" />
              </div>
              <span className="rounded-full bg-pink-50 px-3 py-1 text-xs font-bold text-primary">{recipe.baby_age}</span>
            </div>
            <h2 className="mt-4 text-xl font-extrabold">{recipe.title}</h2>
            <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-neutral/65">{asText(recipe.tips)}</p>
          </Link>
        ))}
      </section>
    </main>
  );
}

function MpasiDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [recipe, setRecipe] = useState(fallbackRecipes.find((item) => item.id === id));

  useEffect(() => {
    async function loadRecipe() {
      if (!hasFirebaseConfig) return;
      const data = await fetchMpasiRecipe(id);
      if (data) setRecipe(data);
    }
    loadRecipe();
  }, [id]);

  if (!recipe) {
    return (
      <main className="px-5 py-7">
        <button onClick={() => navigate(-1)} className="btn btn-ghost px-0 text-primary">Kembali</button>
        <p className="mt-6 font-semibold">Resep tidak ditemukan.</p>
      </main>
    );
  }

  return (
    <main className="px-5 py-7">
      <button onClick={() => navigate(-1)} className="btn btn-ghost px-0 text-primary">Kembali</button>
      <section className="mt-3 rounded-lg bg-gradient-to-r from-pink-50 to-cyan-50 p-5">
        <p className="text-sm font-bold text-primary">{recipe.baby_age}</p>
        <h1 className="mt-2 text-3xl font-extrabold leading-tight">{recipe.title}</h1>
      </section>
      <RecipeBlock title="Bahan" value={recipe.ingredients} />
      <RecipeBlock title="Bumbu halus" value={recipe.spices} />
      <RecipeBlock title="Buah" value={recipe.fruits} />
      <RecipeBlock title="Cara membuat" value={recipe.steps} ordered />
      <RecipeBlock title="Tips" value={recipe.tips} />
      <RecipeBlock title="Catatan alergi" value={recipe.allergy_notes} />
    </main>
  );
}

function RecipeBlock({ title, value, ordered = false }) {
  const items = Array.isArray(value) ? value : String(value || '').split('\n').filter(Boolean);
  const List = ordered ? 'ol' : 'ul';
  return (
    <section className="mt-5">
      <h2 className="text-lg font-extrabold">{title}</h2>
      {items.length > 1 ? (
        <List className={`mt-2 space-y-2 text-neutral/75 ${ordered ? 'list-decimal' : 'list-disc'} pl-5`}>
          {items.map((item) => <li key={item}>{item}</li>)}
        </List>
      ) : (
        <p className="mt-2 leading-relaxed text-neutral/75">{items[0] || '-'}</p>
      )}
    </section>
  );
}

function AccountPage({ user }) {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const email = user?.email || 'Preview mode';

  async function handleLogout() {
    await logout();
    navigate('/login', { replace: true });
  }

  return (
    <main className="px-5 py-7">
      <Header title="Akun" subtitle="Kelola sesi aplikasi KIA." />
      <section className="mt-6 rounded-lg border border-base-300 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="avatar placeholder">
            <div className="w-16 rounded-full bg-pink-100 text-primary">
              <span className="text-2xl font-bold">K</span>
            </div>
          </div>
          <div className="min-w-0">
            <p className="truncate text-lg font-extrabold">Keluarga KIA</p>
            <p className="truncate text-sm text-neutral/60">{email}</p>
          </div>
        </div>
        <button className="btn btn-primary mt-6 h-12 w-full rounded-lg text-white" onClick={handleLogout}>
          <Icon name="logout" className="h-5 w-5" /> Logout
        </button>
      </section>
    </main>
  );
}

function Header({ title, subtitle }) {
  return (
    <header>
      <h1 className="text-3xl font-extrabold leading-tight">{title}</h1>
      <p className="mt-2 text-base leading-relaxed text-neutral/65">{subtitle}</p>
    </header>
  );
}

function asText(value) {
  if (Array.isArray(value)) return value.join(', ');
  return value || '';
}

export default function App() {
  const { user, loading } = useAuth();
  const protectedProps = { user, loading };

  return (
    <AppShell user={user}>
      <Routes>
        <Route path="/login" element={<AuthPage mode="login" />} />
        <Route path="/register" element={<AuthPage mode="register" />} />
        <Route path="/" element={<Protected {...protectedProps}><HomePage user={user} /></Protected>} />
        <Route path="/care" element={<Protected {...protectedProps}><BabyCarePage user={user} /></Protected>} />
        <Route path="/perawatan" element={<Protected {...protectedProps}><BabyCarePage user={user} /></Protected>} />
        <Route path="/baby-care" element={<Navigate to="/care" replace />} />
        <Route path="/mpasi" element={<Protected {...protectedProps}><MpasiPage /></Protected>} />
        <Route path="/mpasi/:id" element={<Protected {...protectedProps}><MpasiDetailPage /></Protected>} />
        <Route path="/account" element={<Protected {...protectedProps}><AccountPage user={user} /></Protected>} />
      </Routes>
    </AppShell>
  );
}
