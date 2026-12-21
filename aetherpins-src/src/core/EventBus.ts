type H = (p: any) => void;
export class EventBus {
  private m = new Map<string, Set<H>>();
  on(e: string, h: H) {
    if (!this.m.has(e)) this.m.set(e, new Set());
    this.m.get(e)!.add(h);
  }
  emit(e: string, p?: unknown) { this.m.get(e)?.forEach((h) => h(p)); }
}
 
