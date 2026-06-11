import { supabase } from './supabase.js';
import { seedData } from '../data/seedData.js';

const TABLE = 'nexa_collections';

// Unique per browser tab. Used to ignore realtime echoes of our own writes,
// so a late echo never clobbers newer local typing.
export const CLIENT_ID = `client-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

export async function fetchAllData() {
  const { data: rows, error } = await supabase.from(TABLE).select('name, items');
  if (error) throw new Error(`Gagal load data dari Supabase: ${error.message}`);
  if (!rows || rows.length === 0) {
    // First run on an empty database: seed it.
    await seedCloud('System Seed');
    return clone(seedData);
  }
  // Start from seed so collections added in newer versions always exist,
  // then overlay everything stored in the database.
  const result = clone(seedData);
  rows.forEach((row) => {
    result[row.name] = row.items;
  });
  return result;
}

export async function seedCloud(actor = 'System') {
  const rows = Object.entries(seedData).map(([name, items]) => ({
    name,
    items,
    updated_by: actor,
    client_id: CLIENT_ID,
    updated_at: new Date().toISOString()
  }));
  const { error } = await supabase.from(TABLE).upsert(rows);
  if (error) throw new Error(`Gagal seed database: ${error.message}`);
}

export async function importCloud(parsed, actor = 'Import') {
  const rows = Object.entries(parsed)
    .filter(([name]) => name in seedData)
    .map(([name, items]) => ({
      name,
      items,
      updated_by: actor,
      client_id: CLIENT_ID,
      updated_at: new Date().toISOString()
    }));
  if (!rows.length) throw new Error('Backup JSON tidak berisi koleksi NEXA yang dikenal.');
  const { error } = await supabase.from(TABLE).upsert(rows);
  if (error) throw new Error(`Gagal import backup: ${error.message}`);
}

// Debounced per collection so inputs that commit per keystroke don't spam the database.
const timers = {};
export function pushCollections(partial, actorName, onState) {
  Object.entries(partial).forEach(([name, items]) => {
    clearTimeout(timers[name]);
    timers[name] = setTimeout(async () => {
      onState?.('syncing');
      const { error } = await supabase.from(TABLE).upsert({
        name,
        items,
        updated_by: actorName || 'Unknown',
        client_id: CLIENT_ID,
        updated_at: new Date().toISOString()
      });
      if (error) {
        console.error('Supabase sync error:', error.message);
        onState?.('error');
      } else {
        onState?.('online');
      }
    }, 350);
  });
}

export function subscribeToChanges(onChange, onStatus) {
  const channel = supabase
    .channel('nexa-collections-sync')
    .on('postgres_changes', { event: '*', schema: 'public', table: TABLE }, (payload) => {
      const row = payload.new;
      if (!row?.name) return;
      if (row.client_id === CLIENT_ID) return; // our own write echoing back
      onChange(row.name, row.items);
    })
    .subscribe((status) => onStatus?.(status));
  return () => {
    supabase.removeChannel(channel);
  };
}
