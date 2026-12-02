'use client';
import { useEffect, useState } from 'react';
import {
  DndContext,
  closestCenter,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

interface Bookmark {
  id: number;
  title: string;
  url: string;
  description?: string | null;
}

interface Category {
  id: number;
  name: string;
  bookmarks: Bookmark[];
}

interface AdminLink {
  label: string;
  url: string;
}

function SortableBookmarkItem({
  bm,
  catId,
  canDrag,
  isAdmin,
  getFaviconUrl,
  onSelectLink,
  onEditClick,
  onDelete,
}: {
  bm: Bookmark;
  catId: number;
  canDrag: boolean;
  isAdmin: boolean;
  getFaviconUrl: (url: string) => string;
  onSelectLink: () => void;
  onEditClick: (bm: Bookmark, catId: number) => void;
  onDelete: (id: number) => void;
}) {
  const [copied, setCopied] = useState(false);

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: bm.id, disabled: !canDrag });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 50 : undefined,
  };

  const handleCopy = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    navigator.clipboard.writeText(bm.url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <li
      ref={setNodeRef}
      style={style}
      className={`rounded-lg transition-shadow ${
        isDragging ? 'opacity-80 shadow-xl ring-2 ring-sky-500 bg-slate-800' : ''
      }`}
    >
      <a
        href={bm.url}
        target="_blank"
        rel="noreferrer"
        draggable={false}
        onClick={(e) => {
          e.stopPropagation();
          onSelectLink();
        }}
        className="flex items-center justify-between gap-3 group bg-slate-800/50 hover:bg-slate-800 border border-transparent hover:border-slate-700 p-2.5 rounded-lg transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-3 min-w-0">
          {canDrag && (
            <button
              type="button"
              {...attributes}
              {...listeners}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
              }}
              title="Glisser pour réorganiser"
              className="touch-none text-slate-400 hover:text-slate-200 cursor-grab active:cursor-grabbing select-none px-1 py-1 text-base leading-none shrink-0"
            >
              ⋮⋮
            </button>
          )}
          <img
            src={getFaviconUrl(bm.url)}
            alt=""
            width={20}
            height={20}
            className="w-5 h-5 rounded-sm shrink-0 bg-slate-700/50 object-contain"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
          <div className="min-w-0">
            <span className="text-sky-400 group-hover:text-sky-300 font-medium block truncate transition-colors">
              {bm.title}
            </span>
            {bm.description && (
              <p className="text-xs text-slate-400 mt-0.5 truncate">
                {bm.description}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={handleCopy}
            title="Copier le lien"
            className="text-slate-500 hover:text-emerald-400 text-xs px-2 py-1 rounded opacity-70 group-hover:opacity-100 transition-opacity cursor-pointer"
          >
            {copied ? '✓ Copié' : 'Copier'}
          </button>

          {isAdmin && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onEditClick(bm, catId);
                }}
                title="Modifier"
                className="text-slate-500 hover:text-sky-400 text-sm px-1.5 py-0.5 rounded opacity-70 group-hover:opacity-100 transition-opacity cursor-pointer"
              >
                ✎
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onDelete(bm.id);
                }}
                title="Supprimer"
                className="text-slate-500 hover:text-red-400 text-sm px-1.5 py-0.5 rounded opacity-70 group-hover:opacity-100 transition-opacity cursor-pointer"
              >
                ✕
              </button>
            </>
          )}
        </div>
      </a>
    </li>
  );
}

export default function Home() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const [activeCategoryId, setActiveCategoryId] = useState<number | null>(null);

  const [isAdmin, setIsAdmin] = useState(false);
  const [adminLinks, setAdminLinks] = useState<AdminLink[]>([]);
  const [showLogin, setShowLogin] = useState(false);
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const sensors = useSensors(
    useSensor(MouseSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
    useSensor(TouchSensor, {
      activationConstraint: {
        delay: 150,
        tolerance: 5,
      },
    })
  );

  const checkAuth = async () => {
    try {
      const res = await fetch('/api/auth');
      if (!res.ok) {
        setIsAdmin(false);
        return;
      }
      const data = await res.json();
      setIsAdmin(Boolean(data.isAdmin));
    } catch {
      setIsAdmin(false);
    }
  };

  const fetchBookmarks = async () => {
    try {
      const res = await fetch('/api/bookmarks');
      const data = await res.json();

      if (!res.ok || !Array.isArray(data)) {
        setCategories([]);
        return;
      }

      setCategories(data);
      if (data.length > 0 && !categoryId) {
        setCategoryId(String(data[0].id));
      }
    } catch {
      setCategories([]);
    }
  };

  useEffect(() => {
    checkAuth();
    fetchBookmarks();
  }, []);

  useEffect(() => {
    if (!isAdmin) {
      setAdminLinks([]);
      return;
    }

    fetch('/api/admin-links')
      .then((res) => (res.ok ? res.json() : { links: [] }))
      .then((data) => setAdminLinks(Array.isArray(data.links) ? data.links : []))
      .catch(() => setAdminLinks([]));
  }, [isAdmin]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (!target.closest('.category-card')) {
        setActiveCategoryId(null);
      }
    };

    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });

      if (res.ok) {
        setIsAdmin(true);
        setShowLogin(false);
        setPassword('');
        showToast('Mode Admin activé');
      } else {
        setAuthError('Mot de passe incorrect');
      }
    } catch {
      setAuthError('Erreur de connexion au serveur');
    }
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/auth', { method: 'DELETE' });
    } finally {
      setIsAdmin(false);
      setAdminLinks([]);
      handleCancelEdit();
      showToast('Déconnecté');
    }
  };

  const handleEditClick = (bm: Bookmark, catId: number) => {
    setEditingId(bm.id);
    setTitle(bm.title);
    setUrl(bm.url);
    setDescription(bm.description || '');
    setCategoryId(String(catId));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setTitle('');
    setUrl('');
    setDescription('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    let formattedUrl = url.trim();
    if (!/^https?:\/\//i.test(formattedUrl)) {
      formattedUrl = `https://${formattedUrl}`;
    }

    setIsSubmitting(true);
    try {
      const endpoint = editingId ? `/api/bookmarks/${editingId}` : '/api/bookmarks';
      const method = editingId ? 'PUT' : 'POST';

      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          url: formattedUrl,
          description: description.trim() || null,
          categoryId,
        }),
      });

      if (res.ok) {
        handleCancelEdit();
        fetchBookmarks();
        showToast(editingId ? 'Favori mis à jour !' : 'Favori ajouté !');
      } else if (res.status === 401) {
        setIsAdmin(false);
        showToast('Session expirée, veuillez vous reconnecter');
      } else {
        showToast("Erreur lors de l'enregistrement");
      }
    } catch {
      showToast('Erreur réseau');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Voulez-vous vraiment supprimer ce favori ?')) return;

    try {
      const res = await fetch(`/api/bookmarks/${id}`, { method: 'DELETE' });
      if (res.ok) {
        if (editingId === id) {
          handleCancelEdit();
        }
        fetchBookmarks();
        showToast('Favori supprimé');
      } else if (res.status === 401) {
        setIsAdmin(false);
        showToast('Session expirée');
      } else {
        showToast('Erreur lors de la suppression');
      }
    } catch {
      showToast('Erreur réseau');
    }
  };

  const handleDragEnd = async (event: DragEndEvent, targetCategoryId: number) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const category = categories.find((c) => c.id === targetCategoryId);
    if (!category) return;

    const oldIndex = category.bookmarks.findIndex((b) => b.id === active.id);
    const newIndex = category.bookmarks.findIndex((b) => b.id === over.id);

    if (oldIndex === -1 || newIndex === -1) return;

    const updatedBookmarks = arrayMove(category.bookmarks, oldIndex, newIndex);

    setCategories((prev) =>
      prev.map((c) =>
        c.id === targetCategoryId ? { ...c, bookmarks: updatedBookmarks } : c
      )
    );

    try {
      const res = await fetch('/api/bookmarks/reorder', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderedIds: updatedBookmarks.map((b) => b.id),
        }),
      });

      if (!res.ok) {
        fetchBookmarks();
        showToast('Erreur lors de la réorganisation');
      }
    } catch {
      fetchBookmarks();
      showToast('Erreur réseau');
    }
  };

  const getFaviconUrl = (siteUrl: string) => {
    try {
      const domain = new URL(siteUrl).hostname;
      return `https://www.google.com/s2/favicons?domain=${domain}&sz=32`;
    } catch {
      return '';
    }
  };

  const totalBookmarks = categories.reduce(
    (total, cat) => total + cat.bookmarks.length,
    0
  );

  const canDrag = isAdmin && search.trim() === '';

  return (
    <main className="p-6 md:px-10 md:py-8 max-w-7xl mx-auto w-full">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <h1 className="text-3xl font-bold text-white tracking-tight">
          Mes favoris
        </h1>

        <div className="flex flex-wrap items-center gap-3">
          <div className="bg-slate-900 border border-slate-700 text-slate-300 px-3.5 py-2 rounded-lg text-sm flex items-center gap-2">
            <span>nombre de liens :</span>
            <span className="font-semibold text-sky-400">{totalBookmarks}</span>
          </div>

          <input
            type="text"
            placeholder="Recherche de favoris..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-slate-900 border border-slate-700 text-slate-100 placeholder-slate-400 px-4 py-2 rounded-lg focus:outline-none focus:border-sky-500 w-full md:w-72"
          />

          {isAdmin ? (
            <button
              type="button"
              onClick={handleLogout}
              className="bg-slate-800 hover:bg-red-950/60 border border-slate-700 hover:border-red-800 text-slate-300 hover:text-red-300 px-4 py-2 rounded-lg text-sm transition-colors cursor-pointer"
            >
              Déconnexion
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setShowLogin(!showLogin);
                setAuthError('');
              }}
              className="bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 px-4 py-2 rounded-lg text-sm transition-colors cursor-pointer"
            >
              Mode Admin
            </button>
          )}
        </div>
      </div>

      {!isAdmin && showLogin && (
        <form
          onSubmit={handleLogin}
          className="bg-slate-900 border border-slate-800 p-4 rounded-xl mb-8 flex flex-wrap items-center gap-3 shadow-lg max-w-md ml-auto"
        >
          <input
            type="password"
            placeholder="Mot de passe admin..."
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoFocus
            className="bg-slate-800 border border-slate-700 text-white placeholder-slate-400 px-3 py-2 rounded-lg flex-1 focus:outline-none focus:border-sky-500"
          />
          <button
            type="submit"
            className="bg-sky-600 hover:bg-sky-500 text-white font-medium px-4 py-2 rounded-lg transition-colors cursor-pointer"
          >
            Valider
          </button>
          {authError && (
            <p className="text-red-400 text-xs w-full">{authError}</p>
          )}
        </form>
      )}

      {isAdmin && (
        <div className="mb-10 space-y-4">
          {adminLinks.length > 0 && (
            <div className="flex flex-wrap items-center gap-3">
              {adminLinks.map((link, index) => (
                <a
                  key={index}
                  href={link.url}
                  target="_blank"
                  rel="noreferrer"
                  className="bg-slate-900 hover:bg-slate-800 border border-slate-700 hover:border-sky-500/50 text-sky-400 hover:text-sky-300 text-sm font-medium px-4 py-2 rounded-lg transition-colors"
                >
                  {link.label} ↗
                </a>
              ))}
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex flex-wrap gap-3 shadow-lg"
          >
            <input
              type="text"
              placeholder="Nom du site"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              className="bg-slate-800 border border-slate-700 text-white placeholder-slate-400 p-2.5 rounded-lg flex-1 min-w-[180px] focus:outline-none focus:border-sky-500"
            />
            <input
              type="text"
              placeholder="https://... ou domaine.com"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              required
              className="bg-slate-800 border border-slate-700 text-white placeholder-slate-400 p-2.5 rounded-lg flex-1 min-w-[200px] focus:outline-none focus:border-sky-500"
            />
            <input
              type="text"
              placeholder="Commentaire (optionnel)"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="bg-slate-800 border border-slate-700 text-white placeholder-slate-400 p-2.5 rounded-lg flex-1 min-w-[160px] focus:outline-none focus:border-sky-500"
            />
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="bg-slate-800 border border-slate-700 text-white p-2.5 rounded-lg focus:outline-none focus:border-sky-500"
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className="bg-sky-600 hover:bg-sky-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium px-5 py-2.5 rounded-lg transition-colors cursor-pointer"
              >
                {isSubmitting ? 'Enregistrement...' : editingId ? 'Mise à jour' : 'Ajouter'}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  disabled={isSubmitting}
                  className="bg-slate-700 hover:bg-slate-600 disabled:opacity-50 text-slate-200 font-medium px-4 py-2.5 rounded-lg transition-colors cursor-pointer"
                >
                  Annuler
                </button>
              )}
            </div>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-start">
        {categories.map((cat) => {
          const filteredBookmarks = cat.bookmarks.filter(
            (bm) =>
              bm.title.toLowerCase().includes(search.toLowerCase()) ||
              bm.url.toLowerCase().includes(search.toLowerCase()) ||
              (bm.description?.toLowerCase().includes(search.toLowerCase()) ?? false)
          );

          const isOpen =
            activeCategoryId === cat.id ||
            (search.trim() !== '' && filteredBookmarks.length > 0);

          return (
            <div
              key={cat.id}
              onClick={() =>
                setActiveCategoryId((prev) => (prev === cat.id ? null : cat.id))
              }
              className={`category-card bg-slate-900 border rounded-xl p-5 shadow-md transition-all duration-200 cursor-pointer ${
                isOpen
                  ? 'border-sky-500/60 ring-1 ring-sky-500/30'
                  : 'border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-white">{cat.name}</h2>
                <div className="flex items-center gap-2">
                  <span className="text-xs bg-slate-800 text-slate-400 px-2.5 py-1 rounded-full">
                    {filteredBookmarks.length}
                  </span>
                  <span
                    className={`text-slate-400 text-xs transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-sky-400' : ''
                    }`}
                  >
                    ▼
                  </span>
                </div>
              </div>

              {isOpen && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="mt-4 pt-4 border-t border-slate-800 cursor-default"
                >
                  {filteredBookmarks.length === 0 ? (
                    <p className="text-sm text-slate-500 italic">Aucun favori</p>
                  ) : (
                    <DndContext
                      sensors={sensors}
                      collisionDetection={closestCenter}
                      onDragEnd={(event) => handleDragEnd(event, cat.id)}
                    >
                      <SortableContext
                        items={filteredBookmarks.map((bm) => bm.id)}
                        strategy={verticalListSortingStrategy}
                      >
                        <ul className="space-y-3">
                          {filteredBookmarks.map((bm) => (
                            <SortableBookmarkItem
                              key={bm.id}
                              bm={bm}
                              catId={cat.id}
                              canDrag={canDrag}
                              isAdmin={isAdmin}
                              getFaviconUrl={getFaviconUrl}
                              onSelectLink={() => setActiveCategoryId(null)}
                              onEditClick={handleEditClick}
                              onDelete={handleDelete}
                            />
                          ))}
                        </ul>
                      </SortableContext>
                    </DndContext>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {toastMessage && (
        <div className="fixed bottom-5 right-5 bg-slate-800 border border-sky-500/50 text-white px-4 py-2.5 rounded-lg shadow-xl text-sm z-50">
          {toastMessage}
        </div>
      )}
    </main>
  );
}
