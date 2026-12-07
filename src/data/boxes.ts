import { type QueryResult } from '@tauri-apps/plugin-sql';
import { runExclusive } from './connection';

export interface Box { id: number; name: string; weight: number; }

export const boxService = {
  async getAll(): Promise<Box[]> { return await runExclusive((raw) => raw.select<Box[]>('SELECT id, name, weight FROM boxes ORDER BY name ASC')); },
  async create(name: string, weight: number): Promise<QueryResult> { return await runExclusive((raw) => raw.execute('INSERT INTO boxes (name, weight) VALUES ($1, $2)', [name, weight])); },
  async update(id: number, name: string, weight: number): Promise<QueryResult> { return await runExclusive((raw) => raw.execute('UPDATE boxes SET name = $1, weight = $2 WHERE id = $3', [name, weight, id])); },
  async delete(id: number): Promise<QueryResult> { return await runExclusive((raw) => raw.execute('DELETE FROM boxes WHERE id = $1', [id])); }
};
