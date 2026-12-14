/**
 * Lưới điều hướng 2D (XZ) cho tìm đường chạm-để-đi và tự tìm đường nhiệm vụ.
 * Vật cản: hình tròn và hình chữ nhật xoay. A* 8 hướng + làm mượt đường bằng line-of-sight.
 */
export class NavGrid {
  readonly cells: Uint8Array;
  readonly n: number;
  constructor(readonly size: number, readonly cell = 1) {
    this.n = Math.ceil(size / cell);
    this.cells = new Uint8Array(this.n * this.n);
  }

  toCell(x: number, z: number): [number, number] {
    return [Math.floor((x + this.size / 2) / this.cell), Math.floor((z + this.size / 2) / this.cell)];
  }

  toWorld(cx: number, cz: number): [number, number] {
    return [(cx + 0.5) * this.cell - this.size / 2, (cz + 0.5) * this.cell - this.size / 2];
  }

  inBounds(cx: number, cz: number) {
    return cx >= 0 && cz >= 0 && cx < this.n && cz < this.n;
  }

  blockedCell(cx: number, cz: number) {
    return !this.inBounds(cx, cz) || this.cells[cz * this.n + cx] === 1;
  }

  blocked(x: number, z: number) {
    const [cx, cz] = this.toCell(x, z);
    return this.blockedCell(cx, cz);
  }

  circle(x: number, z: number, r: number, v = 1) {
    const [x0, z0] = this.toCell(x - r, z - r);
    const [x1, z1] = this.toCell(x + r, z + r);
    for (let cz = z0; cz <= z1; cz++)
      for (let cx = x0; cx <= x1; cx++) {
        if (!this.inBounds(cx, cz)) continue;
        const [wx, wz] = this.toWorld(cx, cz);
        if ((wx - x) ** 2 + (wz - z) ** 2 <= r * r) this.cells[cz * this.n + cx] = v;
      }
  }

  rect(x: number, z: number, w: number, d: number, rot = 0, v = 1) {
    const R = Math.hypot(w, d) / 2;
    const c = Math.cos(-rot), s = Math.sin(-rot);
    const [x0, z0] = this.toCell(x - R, z - R);
    const [x1, z1] = this.toCell(x + R, z + R);
    for (let cz = z0; cz <= z1; cz++)
      for (let cx = x0; cx <= x1; cx++) {
        if (!this.inBounds(cx, cz)) continue;
        const [wx, wz] = this.toWorld(cx, cz);
        const lx = (wx - x) * c - (wz - z) * s, lz = (wx - x) * s + (wz - z) * c;
        if (Math.abs(lx) <= w / 2 && Math.abs(lz) <= d / 2) this.cells[cz * this.n + cx] = v;
      }
  }

  /** Viền ngoài khu vực không đi được. */
  border(radius: number) {
    for (let cz = 0; cz < this.n; cz++)
      for (let cx = 0; cx < this.n; cx++) {
        const [wx, wz] = this.toWorld(cx, cz);
        if (Math.max(Math.abs(wx), Math.abs(wz)) > radius) this.cells[cz * this.n + cx] = 1;
      }
  }

  /** Ô trống gần nhất (khi đích nằm trong vật cản). */
  nearestFree(x: number, z: number, maxR = 12): [number, number] | null {
    const [cx, cz] = this.toCell(x, z);
    for (let r = 0; r <= maxR; r++)
      for (let dz = -r; dz <= r; dz++)
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
          if (!this.blockedCell(cx + dx, cz + dz)) return this.toWorld(cx + dx, cz + dz);
        }
    return null;
  }

  lineFree(ax: number, az: number, bx: number, bz: number) {
    const d = Math.hypot(bx - ax, bz - az);
    const steps = Math.ceil(d / (this.cell * 0.5));
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      if (this.blocked(ax + (bx - ax) * t, az + (bz - az) * t)) return false;
    }
    return true;
  }

  findPath(ax: number, az: number, bx: number, bz: number, maxNodes = 40000): [number, number][] | null {
    let goal = [bx, bz] as [number, number];
    if (this.blocked(bx, bz)) {
      const f = this.nearestFree(bx, bz);
      if (!f) return null;
      goal = f;
    }
    if (this.lineFree(ax, az, goal[0], goal[1])) return [goal];
    const [sx, sz] = this.toCell(ax, az);
    const [gx, gz] = this.toCell(goal[0], goal[1]);
    const N = this.n;
    const g = new Float32Array(N * N).fill(Infinity);
    const came = new Int32Array(N * N).fill(-1);
    const closed = new Uint8Array(N * N);
    const heap: [number, number][] = [];
    const push = (f: number, i: number) => {
      heap.push([f, i]);
      let k = heap.length - 1;
      while (k > 0) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; }
    };
    const pop = () => {
      const top = heap[0];
      const last = heap.pop()!;
      if (heap.length) {
        heap[0] = last;
        let k = 0;
        for (;;) {
          const l = 2 * k + 1, r = l + 1;
          let m = k;
          if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
          if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
          if (m === k) break;
          [heap[m], heap[k]] = [heap[k], heap[m]];
          k = m;
        }
      }
      return top;
    };
    const h = (cx: number, cz: number) => { const dx = Math.abs(cx - gx), dz = Math.abs(cz - gz); return dx + dz + (Math.SQRT2 - 2) * Math.min(dx, dz); };
    const si = sz * N + sx;
    g[si] = 0;
    push(h(sx, sz), si);
    let expanded = 0;
    while (heap.length && expanded++ < maxNodes) {
      const [, i] = pop();
      if (closed[i]) continue;
      closed[i] = 1;
      const cx = i % N, cz = (i / N) | 0;
      if (cx === gx && cz === gz) {
        const cellsPath: [number, number][] = [];
        for (let k = i; k !== -1 && k !== si; k = came[k]) cellsPath.push(this.toWorld(k % N, (k / N) | 0));
        cellsPath.reverse();
        cellsPath[cellsPath.length - 1] = goal;
        return this.smooth(ax, az, cellsPath);
      }
      for (let dz = -1; dz <= 1; dz++)
        for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dz) continue;
          const nx = cx + dx, nz = cz + dz;
          if (this.blockedCell(nx, nz)) continue;
          if (dx && dz && (this.blockedCell(cx + dx, cz) || this.blockedCell(cx, cz + dz))) continue;
          const ni = nz * N + nx;
          const ng = g[i] + (dx && dz ? Math.SQRT2 : 1);
          if (ng < g[ni]) { g[ni] = ng; came[ni] = i; push(ng + h(nx, nz), ni); }
        }
    }
    return null;
  }

  private smooth(ax: number, az: number, pts: [number, number][]): [number, number][] {
    const out: [number, number][] = [];
    let cur: [number, number] = [ax, az];
    let i = 0;
    while (i < pts.length) {
      let j = pts.length - 1;
      while (j > i && !this.lineFree(cur[0], cur[1], pts[j][0], pts[j][1])) j--;
      out.push(pts[j]);
      cur = pts[j];
      i = j + 1;
    }
    return out;
  }
}
