// Kotha — Pure HTML, CSS & Vanilla JavaScript Conversational App
// Ready for direct GitHub Pages hosting (zero build tools required).

import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-app.js';
import {
  getAnalytics,
  isSupported as isAnalyticsSupported,
} from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-analytics.js';
import {
  getAuth,
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-auth.js';
import {
  addDoc,
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getFirestore,
  limit,
  limitToLast,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js';

// Your Firebase configuration (project: takia-lamima)
const firebaseConfig = {
  apiKey: 'AIzaSyDSUykgRbTGLSEoYBgv33DmmKq2mdypcZw',
  authDomain: 'takia-lamima.firebaseapp.com',
  projectId: 'takia-lamima',
  storageBucket: 'takia-lamima.firebasestorage.app',
  messagingSenderId: '961515317403',
  appId: '1:961515317403:web:0130f23df0c507e11c7e3e',
  measurementId: 'G-DHPR77S1L6',
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const googleProvider = new GoogleAuthProvider();

// Initialize Analytics safely (skips silently in unsupported browsers)
isAnalyticsSupported()
  .then((supported) => {
    if (supported) getAnalytics(app);
  })
  .catch(() => {});

// Constants
const AVATAR_COLORS = [
  '#0f766e',
  '#1d4ed8',
  '#b45309',
  '#be123c',
  '#4338ca',
  '#334155',
  '#047857',
  '#7c2d12',
];

const QUICK_REACTIONS = ['👍', '❤️', '😂', '😮', '😢', '🙏'];

const EMOJI_CATEGORIES = [
  {
    id: 'smileys',
    icon: '😊',
    emojis: [
      '😀', '😃', '😄', '😁', '😆', '😅', '🤣', '😂',
      '🙂', '😉', '😊', '😇', '🥰', '😍', '🤩', '😘',
      '😋', '😜', '🤪', '😎', '🤓', '🧐', '🤔', '🤭',
      '🤫', '😴', '😌', '😔', '😢', '😭', '😤', '🤯',
    ],
  },
  {
    id: 'gestures',
    icon: '👋',
    emojis: [
      '👋', '🤚', '✋', '👌', '✌️', '🤞', '🤟', '🤘',
      '🤙', '👍', '👎', '✊', '👊', '👏', '🙌', '🫶',
      '🤝', '🙏', '💪', '✍️', '👀', '🫂', '🎉', '✨',
    ],
  },
  {
    id: 'hearts',
    icon: '❤️',
    emojis: [
      '❤️', '🧡', '💛', '💚', '💙', '💜', '🤎', '🖤',
      '🤍', '🩷', '🩵', '💔', '❤️‍🔥', '💕', '💞', '💓',
      '💗', '💖', '💘', '💝', '⭐', '🌟', '💫', '🔥',
    ],
  },
  {
    id: 'food',
    icon: '☕',
    emojis: [
      '☕', '🍵', '🧋', '🥤', '🍕', '🍔', '🍟', '🌮',
      '🍜', '🍣', '🍛', '🍚', '🥟', '🍰', '🧁', '🍩',
      '🍪', '🍫', '🍓', '🥭', '🍉', '🍌', '🍎', '🍿',
    ],
  },
  {
    id: 'fun',
    icon: '🎈',
    emojis: [
      '🎈', '🎊', '🎁', '🎂', '🎵', '🎶', '🎧', '🎮',
      '⚽', '🏏', '🏀', '📸', '📚', '💻', '✈️', '🌙',
      '☀️', '🌈', '🌸', '🌹', '🌻', '🍀', '🦋', '🐱',
    ],
  },
];

const FIRESTORE_RULES_SNIPPET = `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function isSignedIn() {
      return request.auth != null;
    }

    match /users/{uid} {
      allow read: if isSignedIn();
      allow create, update: if isSignedIn() && request.auth.uid == uid;
      allow delete: if false;

      match /blocks/{blockedUid} {
        allow read: if isSignedIn()
          && (request.auth.uid == uid || request.auth.uid == blockedUid);
        allow create, delete: if isSignedIn() && request.auth.uid == uid;
      }
    }

    match /friendRequests/{pairId} {
      allow read: if isSignedIn()
        && request.auth.uid in resource.data.pairIds;
      allow create: if isSignedIn()
        && request.resource.data.fromUid == request.auth.uid
        && request.auth.uid in request.resource.data.pairIds
        && request.resource.data.pairIds.size() == 2
        && request.resource.data.status == 'pending';
      allow update: if isSignedIn()
        && request.auth.uid in resource.data.pairIds
        && request.resource.data.status in ['accepted', 'declined'];
      allow delete: if isSignedIn()
        && request.auth.uid in resource.data.pairIds;
    }

    match /chats/{chatId} {
      allow read: if isSignedIn()
        && request.auth.uid in resource.data.memberIds;
      allow create: if isSignedIn()
        && request.auth.uid in request.resource.data.memberIds;
      allow update: if isSignedIn()
        && request.auth.uid in resource.data.memberIds;
      allow delete: if isSignedIn()
        && resource.data.createdBy == request.auth.uid;

      match /messages/{msgId} {
        allow read: if isSignedIn()
          && request.auth.uid in get(/databases/$(database)/documents/chats/$(chatId)).data.memberIds;
        allow create: if isSignedIn()
          && request.auth.uid in get(/databases/$(database)/documents/chats/$(chatId)).data.memberIds
          && request.resource.data.senderId == request.auth.uid;
        allow update: if isSignedIn()
          && request.auth.uid in get(/databases/$(database)/documents/chats/$(chatId)).data.memberIds;
        allow delete: if isSignedIn()
          && resource.data.senderId == request.auth.uid;
      }
    }
  }
}`;

// Application State
const state = {
  user: null,
  profile: null,
  authMode: 'signin',
  activeTab: 'chats',
  friendsSubTab: 'list',
  users: new Map(), // uid -> user profile
  blockedIds: new Set(),
  blockedByOther: new Map(), // dmOtherUid -> boolean
  requests: new Map(), // pairId -> request doc
  chats: new Map(), // chatId -> chat doc
  activeChatId: null,
  messages: [],
  detailsOpen: false,
  emojiOpen: false,
  emojiCategory: 'smileys',
  openReactMsgId: null,
  selectedProfileColor: AVATAR_COLORS[0],
  selectedGroupColor: AVATAR_COLORS[0],
  nicknameTarget: null, // { chatId, targetUid, originalName }
  confirmCallback: null,
  unsubs: [],
  msgUnsub: null,
  firestoreErrorShown: false,
};

// DOM References
const $ = (id) => document.getElementById(id);

const els = {
  bootScreen: $('boot-screen'),
  authScreen: $('auth-screen'),
  appShell: $('app-shell'),
  toastContainer: $('toast-container'),
  authError: $('auth-error'),
  authForm: $('auth-form'),
  authNameField: $('signup-name-field'),
  authName: $('auth-name'),
  authEmail: $('auth-email'),
  authPassword: $('auth-password'),
  authSubmitBtn: $('auth-submit-btn'),
  googleBtn: $('google-signin-btn'),
  navReqCount: $('nav-req-count'),
  subReqCount: $('sub-req-count'),
  firestoreBanner: $('firestore-banner'),
  firestoreBannerText: $('firestore-banner-text'),
  chatSearchInput: $('chat-search-input'),
  chatList: $('chat-list'),
  friendsSearchWrap: $('friends-search-wrap'),
  peopleSearchInput: $('people-search-input'),
  friendsContent: $('friends-content'),
  profilePreview: $('profile-preview-card'),
  profileForm: $('profile-form'),
  profileName: $('profile-name'),
  profileUsername: $('profile-username'),
  profileBio: $('profile-bio'),
  profileStatus: $('profile-status'),
  profileStatusEmoji: $('profile-status-emoji'),
  profilePhoto: $('profile-photo'),
  colorSwatches: $('color-swatches'),
  chatEmptyState: $('chat-empty-state'),
  chatActiveView: $('chat-active-view'),
  chatHeaderAvatar: $('chat-header-avatar'),
  chatHeaderTitle: $('chat-header-title'),
  chatHeaderSubtitle: $('chat-header-subtitle'),
  messagesScroll: $('messages-scroll'),
  messagesList: $('messages-list'),
  blockedComposerBar: $('blocked-composer-bar'),
  blockedComposerText: $('blocked-composer-text'),
  blockedUnblockBtn: $('blocked-unblock-btn'),
  composerWrap: $('composer-wrap'),
  messageForm: $('message-form'),
  messageInput: $('message-input'),
  sendMessageBtn: $('send-message-btn'),
  emojiToggleBtn: $('emoji-toggle-btn'),
  emojiPicker: $('emoji-picker'),
  emojiCategories: $('emoji-categories'),
  emojiGrid: $('emoji-grid'),
  detailsDrawer: $('details-drawer'),
  detailsContent: $('details-content'),
  groupForm: $('group-form'),
  groupNameInput: $('group-name-input'),
  groupDescInput: $('group-desc-input'),
  groupColorSwatches: $('group-color-swatches'),
  groupFriendsPicker: $('group-friends-picker'),
  nicknameForm: $('nickname-form'),
  nicknameModalDesc: $('nickname-modal-desc'),
  nicknameInput: $('nickname-input'),
  addMemberList: $('add-member-list'),
  setupHostname: $('setup-hostname'),
  setupRulesCode: $('setup-rules-code'),
  confirmModalText: $('confirm-modal-text'),
  confirmModalOk: $('confirm-modal-ok'),
};

// Utilities
function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeHttpUrl(url) {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return '';
}

function makeInitials(name) {
  const parts = String(name || '?')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function pairIdFor(uidA, uidB) {
  return [uidA, uidB].sort().join('_');
}

function directChatIdFor(uidA, uidB) {
  return `dm_${pairIdFor(uidA, uidB)}`;
}

function sanitizeUsername(raw) {
  return String(raw || '')
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, 28);
}

function formatTime(ts) {
  if (!ts) return '';
  const date = typeof ts.toDate === 'function' ? ts.toDate() : new Date(ts);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatShortDate(ts) {
  if (!ts) return '';
  const date = typeof ts.toDate === 'function' ? ts.toDate() : new Date(ts);
  if (Number.isNaN(date.getTime())) return '';
  const now = new Date();
  if (date.toDateString() === now.toDateString()) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

function dateKey(ts) {
  if (!ts) return '';
  const date = typeof ts.toDate === 'function' ? ts.toDate() : new Date(ts);
  if (Number.isNaN(date.getTime())) return '';
  const now = new Date();
  if (date.toDateString() === now.toDateString()) return 'Today';
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return date.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
}

function showToast(message, isError = false) {
  const toast = document.createElement('div');
  toast.className = `toast${isError ? ' error' : ''}`;
  toast.textContent = message;
  els.toastContainer.appendChild(toast);
  window.setTimeout(() => {
    toast.remove();
  }, 3200);
}

function openModal(id) {
  $(id)?.classList.remove('hidden');
}

function closeModal(id) {
  $(id)?.classList.add('hidden');
}

function askConfirm(message, okLabel, onConfirm) {
  els.confirmModalText.textContent = message;
  els.confirmModalOk.textContent = okLabel;
  state.confirmCallback = onConfirm;
  openModal('confirm-modal');
}

function avatarHtml(name, color, photoUrl, sizeClass = 'avatar-md') {
  const safeUrl = safeHttpUrl(photoUrl);
  const bg = escapeHtml(color || AVATAR_COLORS[0]);
  const initials = escapeHtml(makeInitials(name));
  if (safeUrl) {
    return `<div class="avatar ${sizeClass}" style="background:${bg}"><img src="${escapeHtml(safeUrl)}" alt="${escapeHtml(name)}" referrerpolicy="no-referrer" onerror="this.remove()" /></div>`;
  }
  return `<div class="avatar ${sizeClass}" style="background:${bg}">${initials}</div>`;
}

function setAvatarElement(el, name, color, photoUrl) {
  const safeUrl = safeHttpUrl(photoUrl);
  el.style.background = color || AVATAR_COLORS[0];
  el.innerHTML = '';
  if (safeUrl) {
    const img = document.createElement('img');
    img.src = safeUrl;
    img.alt = name || 'Avatar';
    img.referrerPolicy = 'no-referrer';
    img.onerror = () => {
      img.remove();
      el.textContent = makeInitials(name);
    };
    el.appendChild(img);
  } else {
    el.textContent = makeInitials(name);
  }
}

function handleFirestoreIssue(context, error) {
  console.error(`Firestore error (${context}):`, error);
  const code = error && typeof error === 'object' && 'code' in error ? error.code : '';
  if (code === 'permission-denied') {
    els.firestoreBannerText.textContent =
      'Firestore blocked this request. Paste the starter security rules in Firebase Console to enable chats and friend requests.';
    els.firestoreBanner.classList.remove('hidden');
  }
  if (!state.firestoreErrorShown || code !== 'permission-denied') {
    state.firestoreErrorShown = true;
    showToast(error?.message || `Failed to ${context}.`, true);
  }
}

// Name & relationship helpers
function getUserProfile(uid) {
  if (!uid) return null;
  if (state.user && uid === state.user.uid && state.profile) return state.profile;
  return state.users.get(uid) || null;
}

function getBaseName(uid) {
  const p = getUserProfile(uid);
  return p?.displayName || p?.email?.split('@')[0] || 'User';
}

function getDisplayNameInChat(chat, uid) {
  const nick = chat?.nicknames && typeof chat.nicknames[uid] === 'string' ? chat.nicknames[uid].trim() : '';
  if (nick) return nick;
  return getBaseName(uid);
}

function getOtherMemberId(chat) {
  if (!chat || !state.user) return null;
  return (chat.memberIds || []).find((id) => id !== state.user.uid) || null;
}

function getChatTitle(chat) {
  if (!chat) return 'Conversation';
  if (chat.type === 'group') return chat.name || 'Untitled Group';
  const otherId = getOtherMemberId(chat);
  return otherId ? getDisplayNameInChat(chat, otherId) : 'Direct Message';
}

function getAcceptedFriendIds() {
  const ids = [];
  if (!state.user) return ids;
  for (const req of state.requests.values()) {
    if (req.status === 'accepted' && Array.isArray(req.pairIds)) {
      const other = req.pairIds.find((id) => id !== state.user.uid);
      if (other) ids.push(other);
    }
  }
  return Array.from(new Set(ids));
}

function getIncomingPendingRequests() {
  if (!state.user) return [];
  const list = [];
  for (const req of state.requests.values()) {
    if (req.status === 'pending' && req.toUid === state.user.uid) {
      list.push(req);
    }
  }
  return list;
}

function getOutgoingPendingRequests() {
  if (!state.user) return [];
  const list = [];
  for (const req of state.requests.values()) {
    if (req.status === 'pending' && req.fromUid === state.user.uid) {
      list.push(req);
    }
  }
  return list;
}

// Auth Errors Helper
function friendlyAuthError(error) {
  const code = error?.code || '';
  if (code === 'auth/operation-not-allowed') {
    return 'This sign-in method is not enabled yet in Firebase Console → Authentication → Sign-in method.';
  }
  if (code === 'auth/unauthorized-domain') {
    return `Domain "${window.location.hostname}" is not authorized in Firebase Console → Authentication → Settings → Authorized domains.`;
  }
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return 'Incorrect email or password.';
  }
  if (code === 'auth/email-already-in-use') {
    return 'An account already exists with this email. Try signing in instead.';
  }
  if (code === 'auth/weak-password') {
    return 'Password must be at least 6 characters.';
  }
  if (code === 'auth/popup-blocked') {
    return 'Popup was blocked by your browser. Allow popups for this site and try again.';
  }
  return error?.message || 'Authentication failed. Please try again.';
}

// Ensure User Profile Document in Firestore
async function ensureUserProfile(user, preferredName = '') {
  const ref = doc(db, 'users', user.uid);
  const existing = await getDoc(ref);
  if (existing.exists()) {
    state.profile = { uid: user.uid, ...existing.data() };
    syncProfileForm();
    return;
  }

  const displayName = (preferredName || user.displayName || user.email?.split('@')[0] || 'User').slice(0, 50);
  const baseHandle = sanitizeUsername(displayName) || 'user';
  const suffix = user.uid.slice(0, 4).toLowerCase();
  const colorIdx = Math.abs(
    user.uid.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0)
  ) % AVATAR_COLORS.length;

  const newProfile = {
    uid: user.uid,
    displayName,
    username: `${baseHandle}_${suffix}`.slice(0, 28),
    email: user.email || '',
    bio: '',
    statusText: 'Available',
    statusEmoji: '👋',
    avatarColor: AVATAR_COLORS[colorIdx],
    photoURL: user.photoURL || '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  await setDoc(ref, newProfile);
  state.profile = { ...newProfile, createdAt: new Date(), updatedAt: new Date() };
  syncProfileForm();
}

// Subscribe to Real-Time Collections
function teardownListeners() {
  state.unsubs.forEach((fn) => fn());
  state.unsubs = [];
  if (state.msgUnsub) {
    state.msgUnsub();
    state.msgUnsub = null;
  }
}

function startListeners(uid) {
  teardownListeners();
  els.firestoreBanner.classList.add('hidden');
  state.firestoreErrorShown = false;

  // 1. User directory (bounded)
  const usersQ = query(collection(db, 'users'), limit(60));
  state.unsubs.push(
    onSnapshot(
      usersQ,
      (snap) => {
        state.users.clear();
        snap.docs.forEach((d) => {
          const data = d.data();
          state.users.set(d.id, { uid: d.id, ...data });
          if (d.id === uid) {
            state.profile = { uid: d.id, ...data };
            syncProfilePreviewOnly();
          }
        });
        renderAll();
      },
      (err) => handleFirestoreIssue('load users', err)
    )
  );

  // 2. Blocks created by current user
  const blocksQ = query(collection(db, 'users', uid, 'blocks'), limit(100));
  state.unsubs.push(
    onSnapshot(
      blocksQ,
      (snap) => {
        state.blockedIds.clear();
        snap.docs.forEach((d) => state.blockedIds.add(d.id));
        renderAll();
      },
      (err) => handleFirestoreIssue('load blocked users', err)
    )
  );

  // 3. Friend requests involving current user
  const reqQ = query(
    collection(db, 'friendRequests'),
    where('pairIds', 'array-contains', uid),
    limit(100)
  );
  state.unsubs.push(
    onSnapshot(
      reqQ,
      (snap) => {
        state.requests.clear();
        snap.docs.forEach((d) => {
          state.requests.set(d.id, { id: d.id, ...d.data() });
        });
        renderAll();
      },
      (err) => handleFirestoreIssue('load friend requests', err)
    )
  );

  // 4. Conversations involving current user
  const chatsQ = query(
    collection(db, 'chats'),
    where('memberIds', 'array-contains', uid),
    limit(50)
  );
  state.unsubs.push(
    onSnapshot(
      chatsQ,
      (snap) => {
        state.chats.clear();
        snap.docs.forEach((d) => {
          state.chats.set(d.id, { id: d.id, ...d.data() });
        });
        if (state.activeChatId && !state.chats.has(state.activeChatId)) {
          state.activeChatId = null;
          state.detailsOpen = false;
          if (state.msgUnsub) {
            state.msgUnsub();
            state.msgUnsub = null;
          }
        }
        renderAll();
      },
      (err) => handleFirestoreIssue('load chats', err)
    )
  );
}

function subscribeMessages(chatId) {
  if (state.msgUnsub) {
    state.msgUnsub();
    state.msgUnsub = null;
  }
  state.messages = [];
  renderMessages();

  if (!chatId) return;

  const q = query(
    collection(db, 'chats', chatId, 'messages'),
    orderBy('createdAt', 'asc'),
    limitToLast(100)
  );
  state.msgUnsub = onSnapshot(
    q,
    (snap) => {
      const wasAtBottom =
        els.messagesScroll.scrollHeight - els.messagesScroll.scrollTop - els.messagesScroll.clientHeight < 120;
      state.messages = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      renderMessages();
      if (wasAtBottom || snap.docs.length <= 20) {
        els.messagesScroll.scrollTop = els.messagesScroll.scrollHeight;
      }
    },
    (err) => handleFirestoreIssue('load messages', err)
  );
}

async function checkIfBlockedByOther(otherUid) {
  if (!state.user || !otherUid) return false;
  try {
    const snap = await getDoc(doc(db, 'users', otherUid, 'blocks', state.user.uid));
    const isBlocked = snap.exists();
    state.blockedByOther.set(otherUid, isBlocked);
    renderActiveChat();
    return isBlocked;
  } catch {
    return false;
  }
}

// Rendering
function renderAll() {
  const incomingCount = getIncomingPendingRequests().length;
  if (incomingCount > 0) {
    els.navReqCount.textContent = `(${incomingCount})`;
    els.navReqCount.classList.remove('hidden');
    els.subReqCount.textContent = `(${incomingCount})`;
  } else {
    els.navReqCount.classList.add('hidden');
    els.subReqCount.textContent = '';
  }

  renderChatList();
  renderFriendsTab();
  renderActiveChat();
  if (state.detailsOpen) renderDetailsDrawer();
}

function renderChatList() {
  const filter = els.chatSearchInput.value.trim().toLowerCase();
  const chats = Array.from(state.chats.values()).sort((a, b) => {
    const aMs = a.lastMessageAt?.toMillis?.() || a.createdAt?.toMillis?.() || 0;
    const bMs = b.lastMessageAt?.toMillis?.() || b.createdAt?.toMillis?.() || 0;
    return bMs - aMs;
  });

  const filtered = chats.filter((chat) => {
    const title = getChatTitle(chat).toLowerCase();
    const preview = String(chat.lastMessageText || '').toLowerCase();
    return !filter || title.includes(filter) || preview.includes(filter);
  });

  if (filtered.length === 0) {
    els.chatList.innerHTML = `<div class="empty-list">${
      filter
        ? 'No conversations match your search.'
        : 'No conversations yet.<br />Go to <strong>Friends</strong> to add people, or click the group icon above to start a group.'
    }</div>`;
    return;
  }

  els.chatList.innerHTML = filtered
    .map((chat) => {
      const isGroup = chat.type === 'group';
      const otherId = isGroup ? null : getOtherMemberId(chat);
      const otherProfile = otherId ? getUserProfile(otherId) : null;
      const title = getChatTitle(chat);
      const color = isGroup ? chat.color || AVATAR_COLORS[0] : otherProfile?.avatarColor || AVATAR_COLORS[0];
      const photo = isGroup ? '' : otherProfile?.photoURL || '';
      const time = formatShortDate(chat.lastMessageAt || chat.createdAt);
      const blocked = otherId && state.blockedIds.has(otherId);
      const preview = blocked
        ? 'You blocked this user'
        : chat.lastMessageText || (isGroup ? `${(chat.memberIds || []).length} members` : 'Say hello');

      return `
        <button type="button" class="chat-row ${chat.id === state.activeChatId ? 'active' : ''}" data-open-chat="${escapeHtml(chat.id)}">
          ${avatarHtml(title, color, photo, 'avatar-md')}
          <div class="chat-row-body">
            <div class="chat-row-top">
              <span class="chat-row-name">${escapeHtml(title)}</span>
              <span class="chat-row-time">${escapeHtml(time)}</span>
            </div>
            <p class="chat-row-preview">${escapeHtml(preview)}</p>
          </div>
        </button>
      `;
    })
    .join('');

  els.chatList.querySelectorAll('[data-open-chat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      openChat(btn.getAttribute('data-open-chat'));
    });
  });
}

function renderFriendsTab() {
  els.friendsSearchWrap.classList.toggle('hidden', state.friendsSubTab !== 'find');
  const container = els.friendsContent;

  if (state.friendsSubTab === 'list') {
    const friends = getAcceptedFriendIds()
      .filter((id) => !state.blockedIds.has(id))
      .map((id) => getUserProfile(id))
      .filter(Boolean)
      .sort((a, b) => (a.displayName || '').localeCompare(b.displayName || ''));

    if (friends.length === 0) {
      container.innerHTML =
        '<div class="empty-list">No friends added yet.<br />Open <strong>Find</strong> to send a friend request.</div>';
      return;
    }

    container.innerHTML = friends
      .map((person) => {
        const sub = person.statusText
          ? `${person.statusEmoji ? `${person.statusEmoji} ` : ''}${person.statusText}`
          : `@${person.username || 'user'}`;
        return `
          <div class="person-row">
            ${avatarHtml(person.displayName, person.avatarColor, person.photoURL, 'avatar-md')}
            <div class="person-info">
              <div class="person-name">${escapeHtml(person.displayName || 'User')}</div>
              <div class="person-sub">${escapeHtml(sub)}</div>
            </div>
            <div class="person-actions">
              <button type="button" class="btn btn-primary btn-sm" data-dm-user="${escapeHtml(person.uid)}">Message</button>
              <button type="button" class="btn btn-secondary btn-sm" data-block-user="${escapeHtml(person.uid)}">Block</button>
            </div>
          </div>
        `;
      })
      .join('');
  } else if (state.friendsSubTab === 'requests') {
    const incoming = getIncomingPendingRequests();
    const outgoing = getOutgoingPendingRequests();

    if (incoming.length === 0 && outgoing.length === 0) {
      container.innerHTML = '<div class="empty-list">No pending friend requests.</div>';
      return;
    }

    let html = '';
    if (incoming.length > 0) {
      html += '<div class="list-section-title">Incoming requests</div>';
      html += incoming
        .map((req) => {
          const p = getUserProfile(req.fromUid) || { uid: req.fromUid, displayName: 'User' };
          return `
            <div class="person-row">
              ${avatarHtml(p.displayName, p.avatarColor, p.photoURL, 'avatar-md')}
              <div class="person-info">
                <div class="person-name">${escapeHtml(p.displayName || 'User')}</div>
                <div class="person-sub">@${escapeHtml(p.username || 'user')}</div>
              </div>
              <div class="person-actions">
                <button type="button" class="btn btn-primary btn-sm" data-accept-req="${escapeHtml(req.id)}" data-from-uid="${escapeHtml(req.fromUid)}">Accept</button>
                <button type="button" class="btn btn-secondary btn-sm" data-decline-req="${escapeHtml(req.id)}">Decline</button>
              </div>
            </div>
          `;
        })
        .join('');
    }
    if (outgoing.length > 0) {
      html += '<div class="list-section-title">Sent requests</div>';
      html += outgoing
        .map((req) => {
          const p = getUserProfile(req.toUid) || { uid: req.toUid, displayName: 'User' };
          return `
            <div class="person-row">
              ${avatarHtml(p.displayName, p.avatarColor, p.photoURL, 'avatar-md')}
              <div class="person-info">
                <div class="person-name">${escapeHtml(p.displayName || 'User')}</div>
                <div class="person-sub">Pending approval</div>
              </div>
              <div class="person-actions">
                <button type="button" class="btn btn-secondary btn-sm" data-cancel-req="${escapeHtml(req.id)}">Cancel</button>
              </div>
            </div>
          `;
        })
        .join('');
    }
    container.innerHTML = html;
  } else if (state.friendsSubTab === 'find') {
    const q = els.peopleSearchInput.value.trim().toLowerCase();
    const myUid = state.user?.uid;
    const people = Array.from(state.users.values())
      .filter((p) => p.uid !== myUid)
      .filter((p) => {
        if (!q) return true;
        return (
          String(p.displayName || '').toLowerCase().includes(q) ||
          String(p.username || '').toLowerCase().includes(q) ||
          String(p.email || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => (a.displayName || '').localeCompare(b.displayName || ''));

    if (people.length === 0) {
      container.innerHTML = `<div class="empty-list">${
        q
          ? 'No people match your search.'
          : 'No other accounts have joined yet. Share your live link so friends can sign up!'
      }</div>`;
      return;
    }

    container.innerHTML = people
      .map((person) => {
        const pid = pairIdFor(myUid, person.uid);
        const req = state.requests.get(pid);
        const isBlocked = state.blockedIds.has(person.uid);
        let actionHtml = '';

        if (isBlocked) {
          actionHtml = `<button type="button" class="btn btn-secondary btn-sm" data-unblock-user="${escapeHtml(person.uid)}">Unblock</button>`;
        } else if (req && req.status === 'accepted') {
          actionHtml = `<button type="button" class="btn btn-secondary btn-sm" data-dm-user="${escapeHtml(person.uid)}">Message</button>`;
        } else if (req && req.status === 'pending' && req.fromUid === myUid) {
          actionHtml = `<button type="button" class="btn btn-secondary btn-sm" data-cancel-req="${escapeHtml(pid)}">Sent</button>`;
        } else if (req && req.status === 'pending' && req.toUid === myUid) {
          actionHtml = `<button type="button" class="btn btn-primary btn-sm" data-accept-req="${escapeHtml(pid)}" data-from-uid="${escapeHtml(person.uid)}">Accept</button>`;
        } else {
          actionHtml = `<button type="button" class="btn btn-primary btn-sm" data-add-friend="${escapeHtml(person.uid)}">Add friend</button>`;
        }

        return `
          <div class="person-row">
            ${avatarHtml(person.displayName, person.avatarColor, person.photoURL, 'avatar-md')}
            <div class="person-info">
              <div class="person-name">${escapeHtml(person.displayName || 'User')}</div>
              <div class="person-sub">@${escapeHtml(person.username || 'user')}</div>
            </div>
            <div class="person-actions">${actionHtml}</div>
          </div>
        `;
      })
      .join('');
  } else if (state.friendsSubTab === 'blocked') {
    const blocked = Array.from(state.blockedIds).map((id) => getUserProfile(id) || { uid: id, displayName: 'Blocked User' });
    if (blocked.length === 0) {
      container.innerHTML = '<div class="empty-list">You have not blocked anyone.</div>';
      return;
    }
    container.innerHTML = blocked
      .map((person) => `
        <div class="person-row">
          ${avatarHtml(person.displayName, '#64748b', person.photoURL, 'avatar-md')}
          <div class="person-info">
            <div class="person-name">${escapeHtml(person.displayName || 'Blocked User')}</div>
            <div class="person-sub">Blocked</div>
          </div>
          <div class="person-actions">
            <button type="button" class="btn btn-secondary btn-sm" data-unblock-user="${escapeHtml(person.uid)}">Unblock</button>
          </div>
        </div>
      `)
      .join('');
  }

  // Bind dynamic actions inside friends content
  container.querySelectorAll('[data-dm-user]').forEach((btn) =>
    btn.addEventListener('click', () => void openDirectChatWith(btn.getAttribute('data-dm-user')))
  );
  container.querySelectorAll('[data-add-friend]').forEach((btn) =>
    btn.addEventListener('click', () => void sendFriendRequest(btn.getAttribute('data-add-friend')))
  );
  container.querySelectorAll('[data-accept-req]').forEach((btn) =>
    btn.addEventListener('click', () =>
      void acceptFriendRequest(btn.getAttribute('data-accept-req'), btn.getAttribute('data-from-uid'))
    )
  );
  container.querySelectorAll('[data-decline-req], [data-cancel-req]').forEach((btn) =>
    btn.addEventListener('click', () =>
      void deleteFriendRequest(btn.getAttribute('data-decline-req') || btn.getAttribute('data-cancel-req'))
    )
  );
  container.querySelectorAll('[data-block-user]').forEach((btn) =>
    btn.addEventListener('click', () => confirmBlockUser(btn.getAttribute('data-block-user')))
  );
  container.querySelectorAll('[data-unblock-user]').forEach((btn) =>
    btn.addEventListener('click', () => void unblockUser(btn.getAttribute('data-unblock-user')))
  );
}

function renderActiveChat() {
  const chat = state.activeChatId ? state.chats.get(state.activeChatId) : null;
  if (!chat) {
    els.chatEmptyState.classList.remove('hidden');
    els.chatActiveView.classList.add('hidden');
    els.detailsDrawer.classList.add('hidden');
    els.appShell.classList.remove('mobile-chat-open');
    return;
  }

  els.chatEmptyState.classList.add('hidden');
  els.chatActiveView.classList.remove('hidden');
  els.appShell.classList.add('mobile-chat-open');

  const isGroup = chat.type === 'group';
  const otherId = isGroup ? null : getOtherMemberId(chat);
  const otherProfile = otherId ? getUserProfile(otherId) : null;
  const title = getChatTitle(chat);
  const color = isGroup ? chat.color || AVATAR_COLORS[0] : otherProfile?.avatarColor || AVATAR_COLORS[0];
  const photo = isGroup ? '' : otherProfile?.photoURL || '';

  setAvatarElement(els.chatHeaderAvatar, title, color, photo);
  els.chatHeaderTitle.textContent = title;

  if (isGroup) {
    const count = (chat.memberIds || []).length;
    els.chatHeaderSubtitle.textContent = chat.description
      ? `${count} members · ${chat.description}`
      : `${count} ${count === 1 ? 'member' : 'members'}`;
  } else {
    const nick = otherId && chat.nicknames?.[otherId] ? chat.nicknames[otherId] : '';
    const status = otherProfile?.statusText
      ? `${otherProfile.statusEmoji ? `${otherProfile.statusEmoji} ` : ''}${otherProfile.statusText}`
      : `@${otherProfile?.username || 'user'}`;
    els.chatHeaderSubtitle.textContent = nick ? `${otherProfile?.displayName || 'User'} · ${status}` : status;
  }

  const iBlocked = Boolean(otherId && state.blockedIds.has(otherId));
  const theyBlocked = Boolean(otherId && state.blockedByOther.get(otherId));

  if (iBlocked) {
    els.composerWrap.classList.add('hidden');
    els.blockedComposerBar.classList.remove('hidden');
    els.blockedComposerText.textContent = `You blocked ${getBaseName(otherId)}. Unblock to resume messaging.`;
    els.blockedUnblockBtn.classList.remove('hidden');
    els.blockedUnblockBtn.onclick = () => void unblockUser(otherId);
  } else if (theyBlocked) {
    els.composerWrap.classList.add('hidden');
    els.blockedComposerBar.classList.remove('hidden');
    els.blockedComposerText.textContent = 'You cannot send messages in this conversation.';
    els.blockedUnblockBtn.classList.add('hidden');
  } else {
    els.composerWrap.classList.remove('hidden');
    els.blockedComposerBar.classList.add('hidden');
  }
}

function renderMessages() {
  const chat = state.activeChatId ? state.chats.get(state.activeChatId) : null;
  if (!chat) {
    els.messagesList.innerHTML = '';
    return;
  }

  if (state.messages.length === 0) {
    els.messagesList.innerHTML = `<div class="empty-list">No messages yet. Say hello to start the conversation!</div>`;
    return;
  }

  const myUid = state.user?.uid;
  const isGroup = chat.type === 'group';
  let lastDate = '';
  let html = '';

  for (const msg of state.messages) {
    const dk = dateKey(msg.createdAt);
    if (dk && dk !== lastDate) {
      lastDate = dk;
      html += `<div class="date-divider">${escapeHtml(dk)}</div>`;
    }

    if (msg.type === 'system') {
      html += `<div class="system-msg">${escapeHtml(msg.text)}</div>`;
      continue;
    }

    const isOwn = msg.senderId === myUid;
    const senderProfile = getUserProfile(msg.senderId);
    const senderName = getDisplayNameInChat(chat, msg.senderId);
    const reactions = msg.reactions && typeof msg.reactions === 'object' ? msg.reactions : {};
    const reactionEntries = Object.entries(reactions).filter(([, arr]) => Array.isArray(arr) && arr.length > 0);
    const reactBarOpen = state.openReactMsgId === msg.id;

    html += `
      <div class="msg-row ${isOwn ? 'own' : ''}" data-msg-id="${escapeHtml(msg.id)}">
        ${!isOwn ? avatarHtml(senderName, senderProfile?.avatarColor, senderProfile?.photoURL, 'avatar-sm') : ''}
        <div class="msg-col">
          ${!isOwn && isGroup ? `<div class="msg-sender">${escapeHtml(senderName)}</div>` : ''}
          <div class="msg-bubble-wrap">
            <div class="msg-bubble">${escapeHtml(msg.text)}</div>
            <div class="msg-tools ${reactBarOpen ? 'open' : ''}">
              <button type="button" class="msg-tool-btn" data-toggle-react="${escapeHtml(msg.id)}" title="React with emoji" aria-label="React with emoji">☺</button>
              ${isOwn ? `<button type="button" class="msg-tool-btn delete" data-delete-msg="${escapeHtml(msg.id)}" title="Delete message" aria-label="Delete message">×</button>` : ''}
              ${
                reactBarOpen
                  ? `<div class="react-bar">${QUICK_REACTIONS.map(
                      (em) => `<button type="button" class="react-choice" data-pick-react="${escapeHtml(msg.id)}" data-emoji="${em}">${em}</button>`
                    ).join('')}</div>`
                  : ''
              }
            </div>
          </div>
          ${
            reactionEntries.length > 0
              ? `<div class="msg-reactions">${reactionEntries
                  .map(([em, uids]) => {
                    const mine = uids.includes(myUid);
                    return `<button type="button" class="reaction-btn ${mine ? 'mine' : ''}" data-pick-react="${escapeHtml(msg.id)}" data-emoji="${escapeHtml(em)}">${escapeHtml(em)} <span>${uids.length}</span></button>`;
                  })
                  .join('')}</div>`
              : ''
          }
          <span class="msg-time">${escapeHtml(formatTime(msg.createdAt))}</span>
        </div>
      </div>
    `;
  }

  els.messagesList.innerHTML = html;

  els.messagesList.querySelectorAll('[data-toggle-react]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = btn.getAttribute('data-toggle-react');
      state.openReactMsgId = state.openReactMsgId === id ? null : id;
      renderMessages();
    });
  });

  els.messagesList.querySelectorAll('[data-pick-react]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const msgId = btn.getAttribute('data-pick-react');
      const emoji = btn.getAttribute('data-emoji');
      state.openReactMsgId = null;
      void toggleReaction(msgId, emoji);
    });
  });

  els.messagesList.querySelectorAll('[data-delete-msg]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const msgId = btn.getAttribute('data-delete-msg');
      askConfirm('Delete this message for everyone?', 'Delete', () => void deleteMessage(msgId));
    });
  });
}

function renderDetailsDrawer() {
  const chat = state.activeChatId ? state.chats.get(state.activeChatId) : null;
  if (!chat) {
    els.detailsDrawer.classList.add('hidden');
    return;
  }
  els.detailsDrawer.classList.remove('hidden');

  const isGroup = chat.type === 'group';
  const myUid = state.user?.uid;

  if (!isGroup) {
    const otherId = getOtherMemberId(chat);
    const other = otherId ? getUserProfile(otherId) : null;
    const displayName = otherId ? getDisplayNameInChat(chat, otherId) : 'User';
    const currentNick = otherId ? chat.nicknames?.[otherId] || '' : '';
    const isBlocked = otherId && state.blockedIds.has(otherId);

    els.detailsContent.innerHTML = `
      <div class="details-hero">
        ${avatarHtml(displayName, other?.avatarColor, other?.photoURL, 'avatar-lg')}
        <h4>${escapeHtml(displayName)}</h4>
        <p>@${escapeHtml(other?.username || 'user')}</p>
        ${other?.bio ? `<p style="margin-top:6px;color:var(--text-secondary)">${escapeHtml(other.bio)}</p>` : ''}
      </div>

      <div class="details-section">
        <div class="details-section-head">
          <h5>Nickname</h5>
          <button type="button" class="btn btn-secondary btn-sm" id="detail-edit-nick-btn">${currentNick ? 'Edit' : 'Set'}</button>
        </div>
        <p class="modal-desc">${currentNick ? `Displayed as "${escapeHtml(currentNick)}" in this chat.` : 'No nickname set yet.'}</p>
      </div>

      <div class="details-section">
        <div class="details-section-head">
          <h5>Privacy & safety</h5>
        </div>
        ${
          isBlocked
            ? `<button type="button" class="btn btn-secondary btn-full" id="detail-unblock-btn">Unblock ${escapeHtml(getBaseName(otherId))}</button>`
            : `<button type="button" class="btn btn-danger-outline btn-full" id="detail-block-btn">Block ${escapeHtml(getBaseName(otherId))}</button>`
        }
      </div>
    `;

    $('detail-edit-nick-btn')?.addEventListener('click', () => openNicknameModal(chat.id, otherId));
    $('detail-block-btn')?.addEventListener('click', () => confirmBlockUser(otherId));
    $('detail-unblock-btn')?.addEventListener('click', () => void unblockUser(otherId));
  } else {
    const members = (chat.memberIds || []).map((uid) => ({
      uid,
      profile: getUserProfile(uid),
      shown: getDisplayNameInChat(chat, uid),
      base: getBaseName(uid),
      nick: chat.nicknames?.[uid] || '',
    }));

    els.detailsContent.innerHTML = `
      <div class="details-hero">
        ${avatarHtml(chat.name || 'Group', chat.color || AVATAR_COLORS[0], '', 'avatar-lg')}
        <h4>${escapeHtml(chat.name || 'Untitled Group')}</h4>
        <p>${members.length} ${members.length === 1 ? 'member' : 'members'}</p>
        ${chat.description ? `<p style="margin-top:4px;color:var(--text-secondary)">${escapeHtml(chat.description)}</p>` : ''}
      </div>

      <form id="edit-group-form" class="details-section">
        <div class="details-section-head"><h5>Group info</h5></div>
        <div class="field">
          <label for="edit-group-name">Name</label>
          <input id="edit-group-name" type="text" maxlength="50" value="${escapeHtml(chat.name || '')}" required />
        </div>
        <div class="field">
          <label for="edit-group-desc">Description</label>
          <input id="edit-group-desc" type="text" maxlength="120" value="${escapeHtml(chat.description || '')}" placeholder="Add a description" />
        </div>
        <button type="submit" class="btn btn-secondary btn-sm">Update group</button>
      </form>

      <div class="details-section">
        <div class="details-section-head">
          <h5>Members & nicknames</h5>
          <button type="button" class="btn btn-primary btn-sm" id="detail-add-member-btn">Add</button>
        </div>
        <div>
          ${members
            .map(
              (m) => `
              <div class="member-item">
                ${avatarHtml(m.shown, m.profile?.avatarColor, m.profile?.photoURL, 'avatar-sm')}
                <div class="member-item-meta">
                  <div class="member-item-name">${escapeHtml(m.shown)}${m.uid === myUid ? ' (you)' : ''}</div>
                  <div class="member-item-sub">${m.nick ? escapeHtml(m.base) : `@${escapeHtml(m.profile?.username || 'user')}`}</div>
                </div>
                <button type="button" class="btn btn-secondary btn-sm" data-nick-member="${escapeHtml(m.uid)}">Nickname</button>
              </div>
            `
            )
            .join('')}
        </div>
      </div>

      <div class="details-section">
        <button type="button" class="btn btn-danger-outline btn-full" id="detail-leave-group-btn">Leave group</button>
      </div>
    `;

    $('edit-group-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = $('edit-group-name').value.trim().slice(0, 50);
      const description = $('edit-group-desc').value.trim().slice(0, 120);
      if (!name) return;
      try {
        await updateDoc(doc(db, 'chats', chat.id), { name, description });
        showToast('Group updated.');
      } catch (err) {
        handleFirestoreIssue('update group', err);
      }
    });

    $('detail-add-member-btn')?.addEventListener('click', () => openAddMemberModal(chat));
    $('detail-leave-group-btn')?.addEventListener('click', () => {
      askConfirm('Leave this group conversation?', 'Leave group', () => void leaveGroup(chat.id));
    });
    els.detailsContent.querySelectorAll('[data-nick-member]').forEach((btn) => {
      btn.addEventListener('click', () => openNicknameModal(chat.id, btn.getAttribute('data-nick-member')));
    });
  }
}

// Profile UI
function renderColorSwatches(container, selected, onSelect) {
  container.innerHTML = AVATAR_COLORS.map(
    (hex) =>
      `<button type="button" class="color-swatch ${hex === selected ? 'selected' : ''}" data-color="${hex}" style="background:${hex}" aria-label="Color ${hex}"></button>`
  ).join('');
  container.querySelectorAll('[data-color]').forEach((btn) => {
    btn.addEventListener('click', () => {
      onSelect(btn.getAttribute('data-color'));
    });
  });
}

function syncProfileForm() {
  if (!state.profile) return;
  els.profileName.value = state.profile.displayName || '';
  els.profileUsername.value = state.profile.username || '';
  els.profileBio.value = state.profile.bio || '';
  els.profileStatus.value = state.profile.statusText || '';
  els.profileStatusEmoji.value = state.profile.statusEmoji || '';
  els.profilePhoto.value = state.profile.photoURL || '';
  state.selectedProfileColor = state.profile.avatarColor || AVATAR_COLORS[0];
  rebuildProfileSwatches();
  syncProfilePreviewOnly();
}

function rebuildProfileSwatches() {
  renderColorSwatches(els.colorSwatches, state.selectedProfileColor, (hex) => {
    state.selectedProfileColor = hex;
    rebuildProfileSwatches();
    syncProfilePreviewOnly();
  });
}

function syncProfilePreviewOnly() {
  const name = els.profileName.value.trim() || state.profile?.displayName || 'Your name';
  const username = sanitizeUsername(els.profileUsername.value) || state.profile?.username || 'user';
  const status = els.profileStatus.value.trim() || state.profile?.statusText || '';
  const emoji = els.profileStatusEmoji.value.trim() || '';
  const bio = els.profileBio.value.trim() || state.profile?.bio || '';
  const photo = els.profilePhoto.value.trim() || '';

  els.profilePreview.innerHTML = `
    ${avatarHtml(name, state.selectedProfileColor, photo, 'avatar-lg')}
    <p class="profile-preview-name">${escapeHtml(name)}</p>
    <p class="profile-preview-handle">@${escapeHtml(username)}</p>
    ${status ? `<p class="profile-preview-status">${emoji ? `${escapeHtml(emoji)} ` : ''}${escapeHtml(status)}</p>` : ''}
    ${bio ? `<p class="profile-preview-bio">${escapeHtml(bio)}</p>` : ''}
  `;
}

// Emoji Picker
function renderEmojiPicker() {
  els.emojiCategories.innerHTML = EMOJI_CATEGORIES.map(
    (cat) =>
      `<button type="button" class="emoji-cat-btn ${cat.id === state.emojiCategory ? 'active' : ''}" data-emoji-cat="${cat.id}" aria-label="${cat.id}">${cat.icon}</button>`
  ).join('');

  const active = EMOJI_CATEGORIES.find((c) => c.id === state.emojiCategory) || EMOJI_CATEGORIES[0];
  els.emojiGrid.innerHTML = active.emojis
    .map((em) => `<button type="button" class="emoji-item" data-insert-emoji="${em}">${em}</button>`)
    .join('');

  els.emojiCategories.querySelectorAll('[data-emoji-cat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.emojiCategory = btn.getAttribute('data-emoji-cat');
      renderEmojiPicker();
    });
  });

  els.emojiGrid.querySelectorAll('[data-insert-emoji]').forEach((btn) => {
    btn.addEventListener('click', () => {
      insertTextAtCursor(els.messageInput, btn.getAttribute('data-insert-emoji'));
    });
  });
}

function insertTextAtCursor(input, text) {
  const start = input.selectionStart ?? input.value.length;
  const end = input.selectionEnd ?? input.value.length;
  input.value = input.value.slice(0, start) + text + input.value.slice(end);
  input.selectionStart = input.selectionEnd = start + text.length;
  input.focus();
  autoSizeComposer();
}

function autoSizeComposer() {
  els.messageInput.style.height = 'auto';
  els.messageInput.style.height = `${Math.min(els.messageInput.scrollHeight, 140)}px`;
}

// Firestore Actions
async function sendFriendRequest(targetUid) {
  if (!state.user || !targetUid || targetUid === state.user.uid) return;
  const pid = pairIdFor(state.user.uid, targetUid);
  try {
    await setDoc(doc(db, 'friendRequests', pid), {
      fromUid: state.user.uid,
      toUid: targetUid,
      pairIds: [state.user.uid, targetUid].sort(),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    showToast('Friend request sent.');
  } catch (err) {
    handleFirestoreIssue('send friend request', err);
  }
}

async function acceptFriendRequest(pairId, fromUid) {
  if (!state.user || !pairId || !fromUid) return;
  try {
    await updateDoc(doc(db, 'friendRequests', pairId), {
      status: 'accepted',
      updatedAt: serverTimestamp(),
    });
    await ensureDirectChat(fromUid);
    showToast('Friend request accepted.');
  } catch (err) {
    handleFirestoreIssue('accept friend request', err);
  }
}

async function deleteFriendRequest(pairId) {
  if (!pairId) return;
  try {
    await deleteDoc(doc(db, 'friendRequests', pairId));
    showToast('Request removed.');
  } catch (err) {
    handleFirestoreIssue('remove friend request', err);
  }
}

async function ensureDirectChat(otherUid) {
  const chatId = directChatIdFor(state.user.uid, otherUid);
  const chatRef = doc(db, 'chats', chatId);
  const existing = await getDoc(chatRef);
  if (!existing.exists()) {
    await setDoc(chatRef, {
      type: 'direct',
      name: '',
      description: '',
      color: AVATAR_COLORS[0],
      memberIds: [state.user.uid, otherUid].sort(),
      createdBy: state.user.uid,
      nicknames: {},
      lastMessageText: '',
      lastMessageBy: '',
      lastMessageAt: serverTimestamp(),
      createdAt: serverTimestamp(),
    });
  }
  return chatId;
}

async function openDirectChatWith(otherUid) {
  if (!state.user || !otherUid) return;
  try {
    const chatId = await ensureDirectChat(otherUid);
    switchTab('chats');
    openChat(chatId);
  } catch (err) {
    handleFirestoreIssue('open conversation', err);
  }
}

function openChat(chatId) {
  if (!chatId) return;
  state.activeChatId = chatId;
  state.openReactMsgId = null;
  state.emojiOpen = false;
  els.emojiPicker.classList.add('hidden');
  renderChatList();
  renderActiveChat();
  subscribeMessages(chatId);

  const chat = state.chats.get(chatId);
  if (chat && chat.type === 'direct') {
    const otherId = getOtherMemberId(chat);
    if (otherId) void checkIfBlockedByOther(otherId);
  }
  if (state.detailsOpen) renderDetailsDrawer();
}

async function sendMessage(text) {
  const chat = state.activeChatId ? state.chats.get(state.activeChatId) : null;
  const trimmed = text.trim().slice(0, 1500);
  if (!chat || !state.user || !trimmed) return;

  try {
    await addDoc(collection(db, 'chats', chat.id, 'messages'), {
      senderId: state.user.uid,
      type: 'text',
      text: trimmed,
      reactions: {},
      createdAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'chats', chat.id), {
      lastMessageText: trimmed.slice(0, 100),
      lastMessageBy: state.user.uid,
      lastMessageAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreIssue('send message', err);
  }
}

async function toggleReaction(msgId, emoji) {
  if (!state.activeChatId || !state.user || !msgId || !emoji) return;
  const msg = state.messages.find((m) => m.id === msgId);
  if (!msg) return;
  const current = Array.isArray(msg.reactions?.[emoji]) ? msg.reactions[emoji] : [];
  const hasMine = current.includes(state.user.uid);
  try {
    await updateDoc(doc(db, 'chats', state.activeChatId, 'messages', msgId), {
      [`reactions.${emoji}`]: hasMine ? arrayRemove(state.user.uid) : arrayUnion(state.user.uid),
    });
  } catch (err) {
    handleFirestoreIssue('update reaction', err);
  }
}

async function deleteMessage(msgId) {
  if (!state.activeChatId || !msgId) return;
  try {
    await deleteDoc(doc(db, 'chats', state.activeChatId, 'messages', msgId));
    showToast('Message deleted.');
  } catch (err) {
    handleFirestoreIssue('delete message', err);
  }
}

function confirmBlockUser(targetUid) {
  if (!targetUid) return;
  const name = getBaseName(targetUid);
  askConfirm(
    `Block ${name}? They will not be able to send you messages in direct chats.`,
    'Block user',
    () => void blockUser(targetUid)
  );
}

async function blockUser(targetUid) {
  if (!state.user || !targetUid) return;
  try {
    await setDoc(doc(db, 'users', state.user.uid, 'blocks', targetUid), {
      blockedUid: targetUid,
      displayName: getBaseName(targetUid),
      createdAt: serverTimestamp(),
    });
    showToast(`Blocked ${getBaseName(targetUid)}.`);
  } catch (err) {
    handleFirestoreIssue('block user', err);
  }
}

async function unblockUser(targetUid) {
  if (!state.user || !targetUid) return;
  try {
    await deleteDoc(doc(db, 'users', state.user.uid, 'blocks', targetUid));
    showToast(`Unblocked ${getBaseName(targetUid)}.`);
  } catch (err) {
    handleFirestoreIssue('unblock user', err);
  }
}

function openCreateGroupModal() {
  els.groupNameInput.value = '';
  els.groupDescInput.value = '';
  state.selectedGroupColor = AVATAR_COLORS[0];

  const drawGroupColors = () => {
    renderColorSwatches(els.groupColorSwatches, state.selectedGroupColor, (hex) => {
      state.selectedGroupColor = hex;
      drawGroupColors();
    });
  };
  drawGroupColors();

  const friends = getAcceptedFriendIds()
    .filter((id) => !state.blockedIds.has(id))
    .map((id) => getUserProfile(id))
    .filter(Boolean);

  if (friends.length === 0) {
    els.groupFriendsPicker.innerHTML =
      '<div class="empty-list" style="padding:14px;">No friends yet. You can still create the group and add friends later.</div>';
  } else {
    els.groupFriendsPicker.innerHTML = friends
      .map(
        (f) => `
        <label class="picker-row">
          <input type="checkbox" name="group-member" value="${escapeHtml(f.uid)}" />
          ${avatarHtml(f.displayName, f.avatarColor, f.photoURL, 'avatar-sm')}
          <div class="person-info">
            <div class="person-name">${escapeHtml(f.displayName || 'User')}</div>
            <div class="person-sub">@${escapeHtml(f.username || 'user')}</div>
          </div>
        </label>
      `
      )
      .join('');
  }
  openModal('group-modal');
}

function openAddMemberModal(chat) {
  const existingSet = new Set(chat.memberIds || []);
  const candidates = getAcceptedFriendIds()
    .filter((id) => !existingSet.has(id) && !state.blockedIds.has(id))
    .map((id) => getUserProfile(id))
    .filter(Boolean);

  if (candidates.length === 0) {
    els.addMemberList.innerHTML =
      '<div class="empty-list" style="padding:16px;">All of your friends are already in this group.</div>';
  } else {
    els.addMemberList.innerHTML = candidates
      .map(
        (f) => `
        <div class="person-row">
          ${avatarHtml(f.displayName, f.avatarColor, f.photoURL, 'avatar-sm')}
          <div class="person-info">
            <div class="person-name">${escapeHtml(f.displayName || 'User')}</div>
            <div class="person-sub">@${escapeHtml(f.username || 'user')}</div>
          </div>
          <button type="button" class="btn btn-primary btn-sm" data-add-to-group="${escapeHtml(f.uid)}">Add</button>
        </div>
      `
      )
      .join('');
    els.addMemberList.querySelectorAll('[data-add-to-group]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const uid = btn.getAttribute('data-add-to-group');
        btn.disabled = true;
        try {
          await updateDoc(doc(db, 'chats', chat.id), {
            memberIds: arrayUnion(uid),
            lastMessageText: `${getBaseName(uid)} was added to the group`,
            lastMessageBy: state.user.uid,
            lastMessageAt: serverTimestamp(),
          });
          await addDoc(collection(db, 'chats', chat.id, 'messages'), {
            senderId: state.user.uid,
            type: 'system',
            text: `${getBaseName(state.user.uid)} added ${getBaseName(uid)} to the group.`,
            reactions: {},
            createdAt: serverTimestamp(),
          });
          btn.textContent = 'Added';
          showToast(`Added ${getBaseName(uid)}.`);
        } catch (err) {
          btn.disabled = false;
          handleFirestoreIssue('add member', err);
        }
      });
    });
  }
  openModal('add-member-modal');
}

function openNicknameModal(chatId, targetUid) {
  const chat = state.chats.get(chatId);
  if (!chat || !targetUid) return;
  const originalName = getBaseName(targetUid);
  const currentNick = chat.nicknames?.[targetUid] || '';
  state.nicknameTarget = { chatId, targetUid, originalName };
  els.nicknameModalDesc.textContent = `Set a custom nickname for ${originalName} in this conversation. Everyone in the chat will see it.`;
  els.nicknameInput.value = currentNick;
  openModal('nickname-modal');
  window.setTimeout(() => els.nicknameInput.focus(), 50);
}

async function leaveGroup(chatId) {
  if (!state.user || !chatId) return;
  try {
    await addDoc(collection(db, 'chats', chatId, 'messages'), {
      senderId: state.user.uid,
      type: 'system',
      text: `${getBaseName(state.user.uid)} left the group.`,
      reactions: {},
      createdAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'chats', chatId), {
      memberIds: arrayRemove(state.user.uid),
      lastMessageText: `${getBaseName(state.user.uid)} left the group`,
      lastMessageBy: state.user.uid,
      lastMessageAt: serverTimestamp(),
    });
    state.activeChatId = null;
    state.detailsOpen = false;
    showToast('You left the group.');
    renderActiveChat();
  } catch (err) {
    handleFirestoreIssue('leave group', err);
  }
}

// Navigation helpers
function switchTab(tab) {
  state.activeTab = tab;
  document.querySelectorAll('.sidebar-tab').forEach((btn) => {
    btn.classList.toggle('active', btn.getAttribute('data-tab') === tab);
  });
  $('tab-chats').classList.toggle('hidden', tab !== 'chats');
  $('tab-friends').classList.toggle('hidden', tab !== 'friends');
  $('tab-profile').classList.toggle('hidden', tab !== 'profile');
  if (tab === 'profile') {
    syncProfileForm();
    rebuildProfileSwatches();
  }
}

function openSetupModal() {
  els.setupHostname.textContent = window.location.hostname || 'localhost';
  els.setupRulesCode.textContent = FIRESTORE_RULES_SNIPPET;
  openModal('setup-modal');
}

// Event Wiring
function wireEvents() {
  // Auth mode tabs
  document.querySelectorAll('.auth-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.authMode = btn.getAttribute('data-auth-mode');
      document.querySelectorAll('.auth-tab').forEach((b) => {
        const active = b.getAttribute('data-auth-mode') === state.authMode;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', String(active));
      });
      els.authNameField.classList.toggle('hidden', state.authMode !== 'signup');
      els.authSubmitBtn.textContent = state.authMode === 'signup' ? 'Create account' : 'Sign in';
      els.authPassword.autocomplete = state.authMode === 'signup' ? 'new-password' : 'current-password';
      els.authError.classList.add('hidden');
    });
  });

  // Email/Password Auth Submit
  els.authForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    els.authError.classList.add('hidden');
    const email = els.authEmail.value.trim();
    const password = els.authPassword.value;
    const name = els.authName.value.trim();

    if (!email || !password) {
      els.authError.textContent = 'Please enter both email and password.';
      els.authError.classList.remove('hidden');
      return;
    }

    els.authSubmitBtn.disabled = true;
    try {
      if (state.authMode === 'signup') {
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        if (name) {
          await updateProfile(cred.user, { displayName: name.slice(0, 50) });
        }
        await ensureUserProfile(cred.user, name);
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
    } catch (err) {
      els.authError.textContent = friendlyAuthError(err);
      els.authError.classList.remove('hidden');
    } finally {
      els.authSubmitBtn.disabled = false;
    }
  });

  // Google Sign-In
  els.googleBtn.addEventListener('click', async () => {
    els.authError.classList.add('hidden');
    els.googleBtn.disabled = true;
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      if (err?.code !== 'auth/popup-closed-by-user' && err?.code !== 'auth/cancelled-popup-request') {
        els.authError.textContent = friendlyAuthError(err);
        els.authError.classList.remove('hidden');
      }
    } finally {
      els.googleBtn.disabled = false;
    }
  });

  // Sign Out
  $('signout-btn').addEventListener('click', () => {
    askConfirm('Sign out of your account?', 'Sign out', async () => {
      await signOut(auth);
    });
  });

  // Primary Sidebar Tabs
  document.querySelectorAll('.sidebar-tab').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.getAttribute('data-tab')));
  });

  // Friends Sub-Tabs
  document.querySelectorAll('.sub-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.friendsSubTab = btn.getAttribute('data-friends-tab');
      document.querySelectorAll('.sub-tab').forEach((b) => {
        b.classList.toggle('active', b.getAttribute('data-friends-tab') === state.friendsSubTab);
      });
      renderFriendsTab();
    });
  });

  // Search Inputs
  els.chatSearchInput.addEventListener('input', renderChatList);
  els.peopleSearchInput.addEventListener('input', renderFriendsTab);

  // Empty State Buttons & Header Actions
  $('empty-find-btn').addEventListener('click', () => {
    switchTab('friends');
    state.friendsSubTab = 'find';
    document.querySelectorAll('.sub-tab').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-friends-tab') === 'find');
    });
    renderFriendsTab();
    window.setTimeout(() => els.peopleSearchInput.focus(), 50);
  });
  $('empty-group-btn').addEventListener('click', openCreateGroupModal);
  $('new-group-btn').addEventListener('click', openCreateGroupModal);
  $('setup-help-btn').addEventListener('click', openSetupModal);
  $('open-setup-from-auth').addEventListener('click', openSetupModal);
  $('open-setup-from-banner').addEventListener('click', openSetupModal);

  // Mobile Back & Details Drawer
  $('back-to-list-btn').addEventListener('click', () => {
    state.activeChatId = null;
    state.detailsOpen = false;
    if (state.msgUnsub) {
      state.msgUnsub();
      state.msgUnsub = null;
    }
    renderActiveChat();
    renderChatList();
  });

  $('toggle-details-btn').addEventListener('click', () => {
    state.detailsOpen = !state.detailsOpen;
    if (state.detailsOpen) {
      renderDetailsDrawer();
    } else {
      els.detailsDrawer.classList.add('hidden');
    }
  });

  $('close-details-btn').addEventListener('click', () => {
    state.detailsOpen = false;
    els.detailsDrawer.classList.add('hidden');
  });

  // Message Composer
  els.messageInput.addEventListener('input', autoSizeComposer);
  els.messageInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      els.messageForm.requestSubmit();
    }
  });

  els.messageForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const val = els.messageInput.value;
    if (!val.trim()) return;
    els.messageInput.value = '';
    autoSizeComposer();
    state.emojiOpen = false;
    els.emojiPicker.classList.add('hidden');
    await sendMessage(val);
  });

  // Emoji Picker Toggle
  els.emojiToggleBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    state.emojiOpen = !state.emojiOpen;
    els.emojiPicker.classList.toggle('hidden', !state.emojiOpen);
    if (state.emojiOpen) renderEmojiPicker();
  });

  els.emojiPicker.addEventListener('click', (e) => e.stopPropagation());

  document.addEventListener('click', () => {
    let changed = false;
    if (state.emojiOpen) {
      state.emojiOpen = false;
      els.emojiPicker.classList.add('hidden');
    }
    if (state.openReactMsgId) {
      state.openReactMsgId = null;
      changed = true;
    }
    if (changed) renderMessages();
  });

  // Profile Live Preview & Save
  [els.profileName, els.profileUsername, els.profileBio, els.profileStatus, els.profileStatusEmoji, els.profilePhoto].forEach(
    (input) => input.addEventListener('input', syncProfilePreviewOnly)
  );

  els.profileForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!state.user) return;
    const displayName = els.profileName.value.trim().slice(0, 50);
    const username = sanitizeUsername(els.profileUsername.value) || 'user';
    const bio = els.profileBio.value.trim().slice(0, 160);
    const statusText = els.profileStatus.value.trim().slice(0, 40);
    const statusEmoji = els.profileStatusEmoji.value.trim().slice(0, 4);
    const photoRaw = els.profilePhoto.value.trim().slice(0, 400);
    const photoURL = photoRaw ? safeHttpUrl(photoRaw) : '';

    if (!displayName) {
      showToast('Display name cannot be empty.', true);
      return;
    }
    if (photoRaw && !photoURL) {
      showToast('Photo URL must start with https:// or http://.', true);
      return;
    }

    const saveBtn = $('save-profile-btn');
    saveBtn.disabled = true;
    try {
      await setDoc(
        doc(db, 'users', state.user.uid),
        {
          uid: state.user.uid,
          displayName,
          username,
          email: state.user.email || '',
          bio,
          statusText,
          statusEmoji,
          avatarColor: state.selectedProfileColor,
          photoURL,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      showToast('Profile saved.');
    } catch (err) {
      handleFirestoreIssue('save profile', err);
    } finally {
      saveBtn.disabled = false;
    }
  });

  // Create Group Submit
  els.groupForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!state.user) return;
    const name = els.groupNameInput.value.trim().slice(0, 50);
    const description = els.groupDescInput.value.trim().slice(0, 120);
    if (!name) return;

    const checked = Array.from(
      els.groupFriendsPicker.querySelectorAll('input[name="group-member"]:checked')
    ).map((el) => el.value);
    const memberIds = Array.from(new Set([state.user.uid, ...checked]));

    const submitBtn = $('create-group-submit');
    submitBtn.disabled = true;
    try {
      const chatRef = await addDoc(collection(db, 'chats'), {
        type: 'group',
        name,
        description,
        color: state.selectedGroupColor,
        memberIds,
        createdBy: state.user.uid,
        nicknames: {},
        lastMessageText: `${getBaseName(state.user.uid)} created "${name}"`,
        lastMessageBy: state.user.uid,
        lastMessageAt: serverTimestamp(),
        createdAt: serverTimestamp(),
      });
      await addDoc(collection(db, 'chats', chatRef.id, 'messages'), {
        senderId: state.user.uid,
        type: 'system',
        text: `${getBaseName(state.user.uid)} created the group "${name}".`,
        reactions: {},
        createdAt: serverTimestamp(),
      });
      closeModal('group-modal');
      switchTab('chats');
      openChat(chatRef.id);
      showToast('Group created.');
    } catch (err) {
      handleFirestoreIssue('create group', err);
    } finally {
      submitBtn.disabled = false;
    }
  });

  // Save Nickname Submit
  els.nicknameForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const target = state.nicknameTarget;
    if (!target || !state.user) return;
    const nickname = els.nicknameInput.value.trim().slice(0, 40);
    try {
      await updateDoc(doc(db, 'chats', target.chatId), {
        [`nicknames.${target.targetUid}`]: nickname ? nickname : deleteField(),
      });
      const systemText = nickname
        ? `${getBaseName(state.user.uid)} set ${target.originalName}'s nickname to "${nickname}".`
        : `${getBaseName(state.user.uid)} cleared ${target.originalName}'s nickname.`;
      await addDoc(collection(db, 'chats', target.chatId, 'messages'), {
        senderId: state.user.uid,
        type: 'system',
        text: systemText,
        reactions: {},
        createdAt: serverTimestamp(),
      });
      closeModal('nickname-modal');
      showToast(nickname ? 'Nickname updated.' : 'Nickname cleared.');
    } catch (err) {
      handleFirestoreIssue('update nickname', err);
    }
  });

  // Confirm Modal OK
  els.confirmModalOk.addEventListener('click', () => {
    const fn = state.confirmCallback;
    state.confirmCallback = null;
    closeModal('confirm-modal');
    if (fn) fn();
  });

  // Copy Buttons in Setup Modal
  $('copy-hostname-btn').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(window.location.hostname || 'localhost');
      showToast('Hostname copied.');
    } catch {
      showToast('Could not copy hostname.', true);
    }
  });
  $('copy-rules-btn').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(FIRESTORE_RULES_SNIPPET);
      showToast('Firestore rules copied.');
    } catch {
      showToast('Could not copy rules.', true);
    }
  });

  // Generic Modal Close Triggers
  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => closeModal(btn.getAttribute('data-close-modal')));
  });
  document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) backdrop.classList.add('hidden');
    });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      document.querySelectorAll('.modal-backdrop:not(.hidden)').forEach((m) => m.classList.add('hidden'));
    }
  });
}

// Boot
wireEvents();
renderEmojiPicker();

onAuthStateChanged(auth, async (user) => {
  els.bootScreen.classList.add('hidden');
  state.user = user;

  if (!user) {
    teardownListeners();
    state.profile = null;
    state.activeChatId = null;
    state.detailsOpen = false;
    state.users.clear();
    state.blockedIds.clear();
    state.blockedByOther.clear();
    state.requests.clear();
    state.chats.clear();
    state.messages = [];
    els.appShell.classList.add('hidden');
    els.authScreen.classList.remove('hidden');
    return;
  }

  els.authScreen.classList.add('hidden');
  els.appShell.classList.remove('hidden');

  try {
    await ensureUserProfile(user);
  } catch (err) {
    handleFirestoreIssue('initialize profile', err);
  }
  startListeners(user.uid);
});
