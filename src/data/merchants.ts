import { type QueryResult } from '@tauri-apps/plugin-sql';
import { runExclusive } from './connection';

type NullableString = string | null;

export interface Merchant {
  id: number;
  name: string;
  address: NullableString;
  phone: NullableString;
  created_at: NullableString;
}

export const merchantService = {
  async getAll(): Promise<Merchant[]> {
    return await runExclusive((raw) =>
      raw.select<Merchant[]>(
        'SELECT id, name, address, phone, created_at FROM merchants ORDER BY name ASC'
      )
    );
  },
  async create(name: string, address: NullableString, phone: NullableString): Promise<QueryResult> {
    return await runExclusive((raw) => raw.execute(
      'INSERT INTO merchants (name, address, phone) VALUES ($1, $2, $3)', [name, address, phone]
    ));
  },
  async update(id: number, name: string, address: NullableString, phone: NullableString): Promise<QueryResult> {
    return await runExclusive((raw) => raw.execute(
      'UPDATE merchants SET name = $1, address = $2, phone = $3 WHERE id = $4', [name, address, phone, id]
    ));
  },
  async delete(id: number): Promise<QueryResult> {
    return await runExclusive((raw) => raw.execute('DELETE FROM merchants WHERE id = $1', [id]));
  }
};
