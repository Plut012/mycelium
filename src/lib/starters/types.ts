/** A short patch to start playing from. Where its modules sit comes from `arrange`. */
export interface Starter {
  id: string;
  name: string;
  description: string;
  /** `key` names a module for the connections. It defaults to `type`. */
  modules: { type: string; key?: string; params?: Record<string, number | string> }[];
  connections: {
    from: { key: string; port: string };
    to: { key: string; port: string };
  }[];
}
