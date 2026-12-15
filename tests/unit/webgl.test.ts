import { afterEach, describe, expect, it } from 'vitest';
import { detectWebGL, Engine, WebGLUnavailableError } from '../../src/rendering/engine';

describe('WebGL fallback (T-401)', () => {
  const origWindow = globalThis.window;
  const origDocument = globalThis.document;

  afterEach(() => {
    Object.defineProperty(globalThis, 'window', { value: origWindow, configurable: true, writable: true });
    Object.defineProperty(globalThis, 'document', { value: origDocument, configurable: true, writable: true });
  });

  it('detectWebGL trả về ok=false khi không có môi trường trình duyệt', () => {
    const res = detectWebGL();
    expect(res.ok).toBe(false);
    expect(res.reason).toBeTruthy();
  });

  it('detectWebGL trả về ok=false khi trình duyệt không có WebGLRenderingContext', () => {
    Object.defineProperty(globalThis, 'window', { value: {}, configurable: true, writable: true });
    Object.defineProperty(globalThis, 'document', { value: {}, configurable: true, writable: true });
    const res = detectWebGL();
    expect(res.ok).toBe(false);
    expect(res.reason).toContain('WebGLRenderingContext');
  });

  it('detectWebGL trả về ok=false khi canvas.getContext trả về null', () => {
    Object.defineProperty(globalThis, 'window', { value: { WebGLRenderingContext: function () {} }, configurable: true, writable: true });
    Object.defineProperty(globalThis, 'document', { value: {}, configurable: true, writable: true });
    const fakeCanvas = { getContext: () => null } as unknown as HTMLCanvasElement;
    const res = detectWebGL(fakeCanvas);
    expect(res.ok).toBe(false);
    expect(res.reason).toContain('WebGL');
  });

  it('detectWebGL trả về version=2 khi webgl2 khả dụng', () => {
    Object.defineProperty(globalThis, 'window', { value: { WebGL2RenderingContext: function () {} }, configurable: true, writable: true });
    Object.defineProperty(globalThis, 'document', { value: {}, configurable: true, writable: true });
    const fakeCanvas = {
      getContext: (kind: string) => (kind === 'webgl2' ? { getExtension: () => null } : null),
    } as unknown as HTMLCanvasElement;
    const res = detectWebGL(fakeCanvas);
    expect(res).toEqual({ ok: true, version: 2 });
  });

  it('Engine ném WebGLUnavailableError thay vì lỗi không rõ khi không có WebGL', () => {
    Object.defineProperty(globalThis, 'window', { value: {}, configurable: true, writable: true });
    const fakeCanvas = { getContext: () => null } as unknown as HTMLCanvasElement;
    expect(() => new Engine(fakeCanvas)).toThrow(WebGLUnavailableError);
  });
});
