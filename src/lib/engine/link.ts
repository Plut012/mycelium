/** A rack as the part of a link after the #, compressed. */

import type { RackState } from "./Rack.js";

async function compress(data: string): Promise<string> {
  const bytes = new TextEncoder().encode(data);
  const cs = new CompressionStream("gzip");
  const writer = cs.writable.getWriter();
  writer.write(bytes);
  writer.close();
  const compressed = await new Response(cs.readable).arrayBuffer();
  // base64url encode
  return btoa(String.fromCharCode(...new Uint8Array(compressed)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

async function decompress(encoded: string): Promise<string> {
  // base64url decode
  const b64 = encoded.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(b64);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  const ds = new DecompressionStream("gzip");
  const writer = ds.writable.getWriter();
  // What's wrong with a broken link shows when it's read, below
  writer.write(bytes).catch(() => {});
  writer.close().catch(() => {});
  const decompressed = await new Response(ds.readable).arrayBuffer();
  return new TextDecoder().decode(decompressed);
}

export async function toHash(state: RackState): Promise<string> {
  return `#${await compress(JSON.stringify(state))}`;
}

/** Throws if it isn't a rack. */
export async function fromHash(hash: string): Promise<RackState> {
  const state = JSON.parse(await decompress(hash.replace(/^#/, ""))) as RackState;
  if (!Array.isArray(state.modules) || !Array.isArray(state.connections)) throw new Error("Not a rack");
  return state;
}
