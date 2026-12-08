import { getDb } from '../config/firebase.js';

const COLLECTION = 'tasks';

export async function listTasks(filters = {}) {
  const db = getDb();
  let query = db.collection(COLLECTION);

  if (filters.status && filters.status !== 'All') {
    query = query.where('status', '==', filters.status);
  }
  if (filters.category && filters.category !== 'All') {
    query = query.where('category', '==', filters.category);
  }
  if (filters.priority && filters.priority !== 'All') {
    query = query.where('priority', '==', filters.priority);
  }

  const snapshot = await query.get();
  const tasks = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));

  tasks.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  return tasks;
}

export async function getTaskById(id) {
  const db = getDb();
  const doc = await db.collection(COLLECTION).doc(id).get();
  if (!doc.exists) return null;
  return { id: doc.id, ...doc.data() };
}

export async function createTask(data) {
  const db = getDb();
  const ref = db.collection(COLLECTION).doc();
  const now = new Date().toISOString();

  const task = {
    id: ref.id,
    title: data.title,
    description: data.description || '',
    category: data.category || 'Others',
    priority: data.priority || 'Medium',
    deadline: data.deadline || '',
    status: data.status || 'Pending',
    createdAt: now,
    updatedAt: now,
    reminderSent: false,
    overdueReminderSent: false,
  };

  await ref.set(task);
  return task;
}

export async function updateTask(id, updates) {
  const db = getDb();
  const ref = db.collection(COLLECTION).doc(id);
  const existingSnap = await ref.get();
  if (!existingSnap.exists) return null;

  const existing = existingSnap.data();
  const now = new Date().toISOString();

  const nextUpdates = {
    ...updates,
    updatedAt: now,
  };

  // If deadline changed, allow a fresh reminder for the new due date
  if (updates.deadline !== undefined && updates.deadline !== existing.deadline) {
    nextUpdates.reminderSent = false;
    nextUpdates.overdueReminderSent = false;
  }

  await ref.update(nextUpdates);
  const updatedSnap = await ref.get();
  return { id: updatedSnap.id, ...updatedSnap.data() };
}

export async function deleteTask(id) {
  const db = getDb();
  const ref = db.collection(COLLECTION).doc(id);
  const existingSnap = await ref.get();
  if (!existingSnap.exists) return false;
  await ref.delete();
  return true;
}

export async function toggleTaskComplete(id, requestedStatus) {
  const db = getDb();
  const ref = db.collection(COLLECTION).doc(id);
  const snap = await ref.get();
  if (!snap.exists) return null;

  const current = snap.data();
  const nextStatus =
    requestedStatus && ['Pending', 'Completed'].includes(requestedStatus)
      ? requestedStatus
      : current.status === 'Completed'
        ? 'Pending'
        : 'Completed';

  await ref.update({
    status: nextStatus,
    updatedAt: new Date().toISOString(),
  });

  const updated = await ref.get();
  return { id: updated.id, ...updated.data() };
}
