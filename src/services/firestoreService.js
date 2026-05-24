import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { firestore } from '../lib/firebase';

const careCards = 'careCards';
const careChecklists = 'careChecklists';
const careChecklistItems = 'careChecklistItems';
const careCardComments = 'careCardComments';
const careCardActivities = 'careCardActivities';
const mpasiRecipes = 'mpasiRecipes';

function withId(snapshot) {
  return { id: snapshot.id, ...snapshot.data() };
}

export async function fetchCareCards(userId) {
  const cardsSnapshot = await getDocs(query(collection(firestore, careCards), where('userId', '==', userId), orderBy('position', 'asc')));
  const cards = cardsSnapshot.docs.map(withId);
  if (!cards.length) return [];

  const cardIds = cards.map((card) => card.id);
  const [checklists, items, comments] = await Promise.all([
    fetchByChunks(careChecklists, 'cardId', cardIds, 'createdAt'),
    fetchByChunks(careChecklistItems, 'cardId', cardIds, 'position'),
    fetchByChunks(careCardComments, 'cardId', cardIds, 'createdAt'),
  ]);

  return cards.map((card) => ({
    ...card,
    checklists: checklists
      .filter((checklist) => checklist.cardId === card.id)
      .map((checklist) => ({
        ...checklist,
        items: items
          .filter((item) => item.checklistId === checklist.id)
          .sort((a, b) => (a.position || 0) - (b.position || 0)),
      })),
    comments: comments.filter((comment) => comment.cardId === card.id),
    comments_count: comments.filter((comment) => comment.cardId === card.id).length,
  }));
}

async function fetchByChunks(collectionName, field, ids, orderField) {
  const chunks = [];
  for (let index = 0; index < ids.length; index += 10) chunks.push(ids.slice(index, index + 10));
  const snapshots = await Promise.all(
    chunks.map((chunk) => getDocs(query(collection(firestore, collectionName), where(field, 'in', chunk), orderBy(orderField, 'asc')))),
  );
  return snapshots.flatMap((snapshot) => snapshot.docs.map(withId));
}

export async function createCareCard(userId, title, position) {
  const ref = await addDoc(collection(firestore, careCards), {
    userId,
    title,
    description: '',
    position,
    label_name: '',
    label_color: '#d60056',
    due_date: '',
    member_count: 1,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return { id: ref.id, userId, title, description: '', position, label_name: '', label_color: '#d60056', due_date: '', member_count: 1, checklists: [], comments: [] };
}

export async function updateCareCard(cardId, patch) {
  await updateDoc(doc(firestore, careCards, cardId), { ...patch, updatedAt: serverTimestamp() });
}

export async function updateCareCardPositions(cards) {
  const batch = writeBatch(firestore);
  cards.forEach((card) => batch.update(doc(firestore, careCards, card.id), { position: card.position, updatedAt: serverTimestamp() }));
  await batch.commit();
}

export async function createChecklist(userId, cardId, title = 'Checklist') {
  const ref = await addDoc(collection(firestore, careChecklists), {
    userId,
    cardId,
    title,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  await logActivity(userId, cardId, 'Checklist ditambahkan');
  return { id: ref.id, userId, cardId, title, items: [] };
}

export async function deleteChecklist(checklistId) {
  await deleteDoc(doc(firestore, careChecklists, checklistId));
}

export async function createChecklistItem(userId, cardId, checklistId, text, position) {
  const ref = await addDoc(collection(firestore, careChecklistItems), {
    userId,
    cardId,
    checklistId,
    text,
    is_checked: false,
    position,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return { id: ref.id, userId, cardId, checklistId, text, is_checked: false, position };
}

export async function updateChecklistItem(itemId, patch) {
  await updateDoc(doc(firestore, careChecklistItems, itemId), { ...patch, updatedAt: serverTimestamp() });
}

export async function fetchComments(cardId) {
  const snapshot = await getDocs(query(collection(firestore, careCardComments), where('cardId', '==', cardId), orderBy('createdAt', 'asc')));
  return snapshot.docs.map(withId);
}

export async function createComment(userId, cardId, comment, authorName) {
  const ref = await addDoc(collection(firestore, careCardComments), {
    userId,
    cardId,
    comment,
    authorName: authorName || 'Keluarga KIA',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  await logActivity(userId, cardId, 'Komentar ditambahkan');
  return { id: ref.id, userId, cardId, comment, authorName: authorName || 'Keluarga KIA' };
}

export async function updateComment(commentId, comment) {
  await updateDoc(doc(firestore, careCardComments, commentId), { comment, updatedAt: serverTimestamp() });
}

export async function deleteComment(commentId) {
  await deleteDoc(doc(firestore, careCardComments, commentId));
}

export async function logActivity(userId, cardId, message) {
  await addDoc(collection(firestore, careCardActivities), {
    userId,
    cardId,
    message,
    createdAt: serverTimestamp(),
  });
}

export async function fetchMpasiRecipes(fallbackRecipes) {
  const snapshot = await getDocs(query(collection(firestore, mpasiRecipes), orderBy('createdAt', 'desc'), limit(50)));
  const recipes = snapshot.docs.map(withId);
  return recipes.length ? recipes : fallbackRecipes;
}

export async function fetchMpasiRecipe(recipeId) {
  const snapshot = await getDoc(doc(firestore, mpasiRecipes, recipeId));
  return snapshot.exists() ? withId(snapshot) : null;
}
