import { doc, getDoc, increment, onSnapshot, runTransaction, setDoc } from "firebase/firestore";
import { app } from "../firebase/firebase.js";
import { db, profileStatsRef } from "../firebase/firestore.js";

const ABACUS_BASE = "https://abacus.jasoncameron.dev";
const ABACUS_NS = "phamvutuananh-profile";
const VIEW_COOLDOWN_MS = 6 * 60 * 60 * 1000; // 1 real view per visitor every 6 hours

const likedStorageKey = "profile:stats:liked";
const lastViewedAtKey = "profile:stats:lastViewedAt";
const localLikesKey = "profile:stats:localLikes";
const localViewsKey = "profile:stats:localViews";
const clientIdStorageKey = "profile:stats:clientId";
const likesCollection = "profileLikes";

const isFirebaseConfigured = Boolean(
  app?.options?.apiKey &&
  !String(app.options.apiKey).includes("YOUR_FIREBASE") &&
  app?.options?.projectId &&
  !String(app.options.projectId).includes("your-project")
);

const state = {
  likes: Number(localStorage.getItem(localLikesKey) || 0),
  views: Number(localStorage.getItem(localViewsKey) || 0),
  pendingLikes: 0,
  viewRecordedThisLoad: false
};

function getClientId() {
  const current = localStorage.getItem(clientIdStorageKey);
  if (current) return current;

  const id = crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  localStorage.setItem(clientIdStorageKey, id);
  return id;
}

function likedRef() {
  return doc(db, likesCollection, getClientId());
}

function hasLiked() {
  return localStorage.getItem(likedStorageKey) === "1";
}

function setLiked(value) {
  localStorage.setItem(likedStorageKey, value ? "1" : "0");
}

function canCountNewView() {
  const last = Number(localStorage.getItem(lastViewedAtKey) || 0);
  return !Number.isFinite(last) || Date.now() - last >= VIEW_COOLDOWN_MS;
}

function markViewedNow() {
  localStorage.setItem(lastViewedAtKey, String(Date.now()));
}

function saveLocalStats() {
  localStorage.setItem(localLikesKey, String(Math.max(0, state.likes)));
  localStorage.setItem(localViewsKey, String(Math.max(0, state.views)));
}

function formatNumber(value) {
  return new Intl.NumberFormat("en-US").format(Number(value || 0));
}

function renderStats({ likeEl, viewEl }) {
  if (likeEl) likeEl.textContent = formatNumber(state.likes + state.pendingLikes);
  if (viewEl) viewEl.textContent = formatNumber(state.views);
}

function renderLikedState({ likeButton }) {
  likeButton?.classList.toggle("active", hasLiked());
  likeButton?.setAttribute("aria-pressed", hasLiked() ? "true" : "false");
}

function triggerHeartBurst(likeButton) {
  if (!likeButton) return;

  likeButton.classList.remove("is-popping");
  void likeButton.offsetWidth;
  likeButton.classList.add("is-popping");
  setTimeout(() => likeButton.classList.remove("is-popping"), 520);

  const rect = likeButton.getBoundingClientRect();
  const cx = rect.left + rect.width * 0.35;
  const cy = rect.top + rect.height * 0.5;

  const ring = document.createElement("span");
  ring.className = "heart-burst-ring";
  ring.style.left = `${cx}px`;
  ring.style.top = `${cy}px`;
  document.body.appendChild(ring);
  ring.addEventListener("animationend", () => ring.remove(), { once: true });

  const colors = ["#ff2f5e", "#ff6ec7", "#ff8fa3", "#ffffff", "#7ef9ff"];
  const glyphs = ["❤", "❤", "❤", "✦", "♥"];
  const count = 11;

  for (let i = 0; i < count; i++) {
    const p = document.createElement("span");
    p.className = "heart-burst-particle";
    p.textContent = glyphs[i % glyphs.length];

    const angle = (-Math.PI * 0.88) + (Math.PI * 0.76) * (i / (count - 1)) + (Math.random() - 0.5) * 0.25;
    const dist = 36 + Math.random() * 44;
    const tx = Math.cos(angle) * dist;
    const ty = Math.sin(angle) * dist - (16 + Math.random() * 24);
    const rot = (Math.random() - 0.5) * 55;
    const size = 10 + Math.random() * 8;
    const color = colors[i % colors.length];

    p.style.left = `${cx}px`;
    p.style.top = `${cy}px`;
    p.style.fontSize = `${size}px`;
    p.style.color = color;
    p.style.setProperty("--tx", `${tx.toFixed(1)}px`);
    p.style.setProperty("--ty", `${ty.toFixed(1)}px`);
    p.style.setProperty("--rot", `${rot.toFixed(1)}deg`);
    p.style.animationDelay = `${(Math.random() * 60).toFixed(0)}ms`;

    document.body.appendChild(p);
    p.addEventListener("animationend", () => p.remove(), { once: true });
  }
}

async function abacusRequest(action, key) {
  const res = await fetch(`${ABACUS_BASE}/${action}/${ABACUS_NS}/${key}`, {
    method: "GET",
    cache: "no-store"
  });
  if (!res.ok) return null;
  const data = await res.json();
  return Number.isFinite(Number(data?.value)) ? Number(data.value) : null;
}

async function fetchGlobalStats(elements) {
  try {
    const [views, likes] = await Promise.all([
      abacusRequest("get", "views"),
      abacusRequest("get", "likes")
    ]);
    if (views !== null) state.views = Math.max(views, state.views);
    if (likes !== null) state.likes = Math.max(likes, state.likes);
    saveLocalStats();
    renderStats(elements);
  } catch (err) {}
}

async function recordRealView(elements) {
  if (state.viewRecordedThisLoad) return;
  state.viewRecordedThisLoad = true;

  if (!canCountNewView()) return;
  markViewedNow();

  if (isFirebaseConfigured) {
    try {
      await ensureStatsDocument();
      await setDoc(profileStatsRef, { views: increment(1) }, { merge: true });
    } catch (err) {}
    return;
  }

  try {
    const nextViews = await abacusRequest("hit", "views");
    if (nextViews !== null) {
      state.views = nextViews;
    } else {
      state.views += 1;
    }
  } catch (err) {
    state.views += 1;
  }
  saveLocalStats();
  renderStats(elements);
}

async function ensureStatsDocument() {
  const snapshot = await getDoc(profileStatsRef);
  if (snapshot.exists()) return;
  await setDoc(profileStatsRef, { likes: 0, views: 0 }, { merge: true });
}

async function handleLikeClick(elements) {
  triggerHeartBurst(elements.likeButton);

  // Already liked by this visitor: replay burst without inflating global count
  if (hasLiked()) return;

  setLiked(true);
  renderLikedState(elements);

  if (!isFirebaseConfigured) {
    state.likes += 1;
    saveLocalStats();
    renderStats(elements);
    try {
      const nextLikes = await abacusRequest("hit", "likes");
      if (nextLikes !== null) {
        state.likes = nextLikes;
        saveLocalStats();
        renderStats(elements);
      }
    } catch (err) {}
    return;
  }

  state.pendingLikes += 1;
  renderStats(elements);

  let didCreateLike = false;
  try {
    await runTransaction(db, async (transaction) => {
      const likedSnapshot = await transaction.get(likedRef());
      if (likedSnapshot.exists()) return;

      didCreateLike = true;
      transaction.set(likedRef(), {
        liked: true,
        likedAt: new Date().toISOString()
      });
      transaction.set(profileStatsRef, { likes: increment(1) }, { merge: true });
    });

    if (!didCreateLike) {
      state.pendingLikes = Math.max(0, state.pendingLikes - 1);
      renderStats(elements);
    }
  } catch (error) {
    state.likes += state.pendingLikes;
    state.pendingLikes = 0;
    saveLocalStats();
    renderStats(elements);
  }
}

export async function initProfileCounters() {
  const elements = {
    likeButton: document.querySelector("[data-like-button]"),
    likeEl: document.querySelector("[data-like-count]"),
    viewEl: document.querySelector("[data-view-count]")
  };

  if (!elements.likeEl || !elements.viewEl) return;

  renderLikedState(elements);
  renderStats(elements);

  elements.likeButton?.addEventListener("click", (event) => {
    event.stopPropagation();
    handleLikeClick(elements);
  });
  elements.likeButton?.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    event.stopPropagation();
    handleLikeClick(elements);
  });

  // Count a real view only after visitor actually enters past the gate
  window.addEventListener("profile:entered", () => {
    recordRealView(elements);
  }, { once: true });

  if (!isFirebaseConfigured) {
    await fetchGlobalStats(elements);
    return;
  }

  try {
    const likedSnapshot = await getDoc(likedRef());
    if (likedSnapshot.exists()) {
      setLiked(true);
      renderLikedState(elements);
    } else if (hasLiked()) {
      await setDoc(likedRef(), {
        liked: true,
        likedAt: new Date().toISOString()
      });
    }
  } catch (error) {}

  onSnapshot(profileStatsRef, (snapshot) => {
    const data = snapshot.data() || {};
    const nextLikes = Number(data.likes || 0);
    const acknowledgedLikes = Math.max(0, nextLikes - state.likes);

    state.likes = nextLikes;
    state.views = Number(data.views || 0);
    state.pendingLikes = Math.max(0, state.pendingLikes - acknowledgedLikes);
    renderStats(elements);
  });
}
