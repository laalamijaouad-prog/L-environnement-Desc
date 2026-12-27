const DB_NAME = "desc_environnement_db";
const DB_VERSION = 1;
const STORE_NAME = "inspections";

function openDB() {
  return new Promise((resolve, reject) => {
    if (!("indexedDB" in window)) {
      reject(new Error("IndexedDB غير مدعوم في هذا المتصفح"));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, {
          keyPath: "id",
          autoIncrement: true,
        });
        store.createIndex("pairId", "pairId", { unique: false });
        store.createIndex("timestamp", "timestamp", { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("تعذر فتح قاعدة البيانات"));
  });
}

export async function addInspection(record) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    const payload = {
      ...record,
      createdAt: record.createdAt || new Date().toISOString(),
    };
    const req = store.add(payload);

    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error("تعذر حفظ العنصر"));
    tx.oncomplete = () => db.close();
  });
}

export async function getAllInspections() {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const store = tx.objectStore(STORE_NAME);
    const req = store.getAll();

    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error || new Error("تعذر قراءة العناصر"));
    tx.oncomplete = () => db.close();
  });
}

export async function deleteInspection(id) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    const req = store.delete(id);

    req.onsuccess = () => resolve(true);
    req.onerror = () => reject(req.error || new Error("تعذر حذف العنصر"));
    tx.oncomplete = () => db.close();
  });
}

export async function clearInspections() {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    const req = store.clear();

    req.onsuccess = () => resolve(true);
    req.onerror = () => reject(req.error || new Error("تعذر تفريغ السجل"));
    tx.oncomplete = () => db.close();
  });
}
