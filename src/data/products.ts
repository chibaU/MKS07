import { type QueryResult } from '@tauri-apps/plugin-sql';
import { runExclusive } from './connection';

export interface Product { id: number; name: string; }

export const productService = {
  async getAll(): Promise<Product[]> { return await runExclusive((raw) => raw.select<Product[]>('SELECT id, name FROM products ORDER BY name ASC')); },
  async create(name: string): Promise<QueryResult> { return await runExclusive((raw) => raw.execute('INSERT INTO products (name) VALUES ($1)', [name])); },
  async update(id: number, name: string): Promise<QueryResult> { return await runExclusive((raw) => raw.execute('UPDATE products SET name = $1 WHERE id = $2', [name, id])); },
  async delete(id: number): Promise<QueryResult> { return await runExclusive((raw) => raw.execute('DELETE FROM products WHERE id = $1', [id])); }
};
