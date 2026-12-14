/** Event bus kiểu an toàn — dùng để tách logic game khỏi UI/rendering. */
export type Handler<T> = (payload: T) => void;

export class EventBus<M extends Record<string, unknown>> {
  private map = new Map<keyof M, Set<Handler<any>>>();
  on<K extends keyof M>(type: K, h: Handler<M[K]>): () => void {
    let set = this.map.get(type);
    if (!set) this.map.set(type, (set = new Set()));
    set.add(h);
    return () => set!.delete(h);
  }
  emit<K extends keyof M>(type: K, payload: M[K]): void {
    this.map.get(type)?.forEach((h) => h(payload));
  }
  clear(): void {
    this.map.clear();
  }
}
