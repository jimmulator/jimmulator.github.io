// Controllers, keys, mouse and glass, all turned into the same few wishes. There is not much to press: it is a waiting room.
export class Input {
  constructor(el) {
    this.key = {}; this.hit = {}; this.prev = {}; this.enabled = false; this.device = matchMedia?.('(pointer: coarse)').matches ? 'touch' : 'key'; this.ptr = { x: 0, y: 0, id: null, far: 0 }; this.turn = [0, 0];
    const on = (t, n, f) => t.addEventListener(n, e => { if (this.enabled) f(e); }), at = e => { const r = el.getBoundingClientRect(); this.ptr.x = (e.clientX - r.left) / r.width * 2 - 1; this.ptr.y = 1 - (e.clientY - r.top) / r.height * 2; };
    on(window, 'keydown', e => { if (e.repeat || /^(Meta|Control|Alt|Tab|F\d)/.test(e.code)) return; if (/^(BUTTON|A)$/.test(e.target.tagName) && /Enter|Space/.test(e.code)) return; this.key[e.code] = 1; this.hit[e.code] = 1; this.device = 'key'; if (/Arrow|Space/.test(e.code)) e.preventDefault(); }); on(window, 'keyup', e => { this.key[e.code] = 0; }); on(window, 'blur', () => { this.key = {}; });
    // Dragging looks around; a press that goes nowhere is a click.
    on(el, 'pointerdown', e => { at(e); if (this.ptr.id !== null) return; this.device = e.pointerType === 'touch' ? 'touch' : 'key'; Object.assign(this.ptr, { id: e.pointerId, lx: e.clientX, ly: e.clientY, far: 0 }); try { el.setPointerCapture(e.pointerId); } catch {} });
    on(el, 'pointermove', e => { if (this.ptr.id !== null && e.pointerId !== this.ptr.id) return; at(e); this.ptr.moved = true; if (this.ptr.id === null) return; const dx = e.clientX - this.ptr.lx, dy = e.clientY - this.ptr.ly; this.ptr.far += Math.hypot(dx, dy); this.turn[0] += dx / innerHeight * 2.2; this.turn[1] += dy / innerHeight * 1.7; this.ptr.lx = e.clientX; this.ptr.ly = e.clientY; });
    on(el, 'pointerup', e => { if (e.pointerId === this.ptr.id) { at(e); this.ptr.id = null; if (this.ptr.far < 8) this.hit.Click = 1; } }); on(el, 'pointercancel', e => { if (e.pointerId === this.ptr.id) this.ptr.id = null; }); el.addEventListener('contextmenu', e => { if (this.enabled) e.preventDefault(); });
  }
  clear() { this.key = {}; this.hit = {}; this.ptr.id = null; this.turn = [0, 0]; this.prev = {}; }
  // A button that was already down when we arrived does not count until it has been let go.
  edge(n, v) { const p = this.prev[n]; this.prev[n] = v; return v && p === false; }
  // src: for a headset, [{ i, p, q, ray, gp }]; for a screen, null.
  read(src) {
    const K = this.key, H = this.hit, o = { dev: this.device, snap: 0, navY: 0, ok: false, yes: false, no: false, menu: false, recentre: false, click: false, hands: [], turn: this.turn };
    if (src) {
      o.dev = 'xr'; for (const s of src) {
        const b = s.gp?.buttons || [], a = s.gp?.axes || [], n = 'h' + s.i, val = i => Math.max(b[i]?.value || 0, b[i]?.pressed ? 1 : 0), x = a[2] ?? a[0] ?? 0, y = a[3] ?? a[1] ?? 0, trig = val(0) > .55, grip = val(1) > .55;
        if (this.edge(n + 't', trig)) o.ok = true; if (this.edge(n + 'a', val(4) > .5)) o.yes = o.ok = true; if (this.edge(n + 'b', val(5) > .5)) { if (s.i) o.no = true; else o.menu = true; } if (this.edge(n + 's', val(3) > .5)) o.recentre = true; const ny = Math.abs(y) > .6 ? Math.sign(y) : 0; if (ny && this.prev[n + 'y'] !== ny) o.navY = ny; this.prev[n + 'y'] = ny; const nx = Math.abs(x) > .65 ? Math.sign(x) : 0; if (nx && this.prev[n + 'x'] !== nx) o.snap = nx; if (Math.abs(x) < .4 || nx) this.prev[n + 'x'] = nx;
        if (s.p) { const g = trig || grip; o.hands.push({ i: s.i, p: s.p, q: s.q, ray: s.ray, grab: g, edge: this.edge(n + 'g', g) }); }
      }
    } else {
      o.navY = (H.ArrowDown ? 1 : 0) - (H.ArrowUp ? 1 : 0); o.click = !!H.Click; o.ok = !!(H.Enter || H.Space || H.Click); o.yes = !!(H.KeyY || H.Yes); o.no = !!(H.KeyN || H.No); o.menu = !!(H.Escape || H.KeyP); if (H.KeyC) o.caps = true;
      for (const g of navigator.getGamepads?.() || []) { if (!g?.connected || g.mapping !== 'standard') continue; const b = i => !!g.buttons[i]?.pressed, [x, y, rx, ry] = g.axes, X = Math.abs(rx) > Math.abs(x) ? rx : x, V = Math.abs(ry) > Math.abs(y) ? ry : y; if (Math.hypot(X, V) > .2) { this.turn[0] -= X * .03; this.turn[1] -= V * .02; } if (this.edge('pa', b(0))) o.ok = o.yes = true; if (this.edge('pb', b(1))) o.no = true; if (this.edge('ps', b(9))) o.menu = true; if (this.edge('pd', b(13))) o.navY = 1; if (this.edge('pu', b(12))) o.navY = -1; }
    }
    this.hit = {}; return o;
  }
}
