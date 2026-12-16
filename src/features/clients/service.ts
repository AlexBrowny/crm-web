import { randomUUID } from "node:crypto";
import { asc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { clients, requests } from "@/db/schema";
import type { ClientInput } from "./schemas";

export interface Client {
  id: string;
  name: string;
  phone: string;
  address: string;
  lat: number;
  lng: number;
}

export interface ClientWithCount extends Client {
  requestCount: number;
}

export type ClientError = "notFound" | "unknown";

export type ClientResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: ClientError };

const clientColumns = {
  id: clients.id,
  name: clients.name,
  phone: clients.phone,
  address: clients.address,
  lat: clients.lat,
  lng: clients.lng,
};

export async function listClients(): Promise<ClientWithCount[]> {
  const rows = await db
    .select({
      ...clientColumns,
      requestCount: sql<number>`count(${requests.id})::int`,
    })
    .from(clients)
    .leftJoin(requests, eq(requests.clientId, clients.id))
    .groupBy(clients.id)
    .orderBy(asc(clients.name));
  return rows;
}

export async function getClient(id: string): Promise<Client | null> {
  const rows = await db
    .select(clientColumns)
    .from(clients)
    .where(eq(clients.id, id))
    .limit(1);
  return rows[0] ?? null;
}

export async function createClient(
  input: ClientInput,
): Promise<ClientResult<{ id: string }>> {
  const id = randomUUID();
  try {
    await db.insert(clients).values({ id, ...input });
  } catch (error: unknown) {
    process.stderr.write(`Не удалось создать клиента: ${String(error)}\n`);
    return { ok: false, error: "unknown" };
  }
  return { ok: true, data: { id } };
}

export async function updateClient(
  id: string,
  input: ClientInput,
): Promise<ClientResult<{ id: string }>> {
  try {
    const updated = await db
      .update(clients)
      .set({ ...input, updatedAt: new Date() })
      .where(eq(clients.id, id))
      .returning({ id: clients.id });
    if (updated.length === 0) return { ok: false, error: "notFound" };
  } catch (error: unknown) {
    process.stderr.write(`Не удалось изменить клиента: ${String(error)}\n`);
    return { ok: false, error: "unknown" };
  }
  return { ok: true, data: { id } };
}
