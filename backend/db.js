import { JSONFilePreset } from 'lowdb/node';

const defaultData = { trees: [], records: [], nextTreeId: 1, nextRecordId: 1 };

let db;
export async function getDb() {
  if (!db) {
    db = await JSONFilePreset('trees.json', defaultData);
  }
  return db;
}
