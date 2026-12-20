import { DG_CONSOLE_SOURCE } from './dg-console-source';
import { exportDgMobileLoadedPublicScripts, type DgMobilePublicSourceManifest } from './dg-mobile-public-source';
import { inspectDgMobileNativeSurface, type DgMobileNativeProbe } from './dg-mobile-native';

export type DgFrame = { contentWindow: any; contentDocument: Document | null };
export type DgInstallResult = 'waiting' | 'installed' | 'cross-origin' | 'blocked';
export type DgInstallMode = 'desktop' | 'mobile';

export function dgFrameInstallMode(frame: DgFrame | null, fallback: DgInstallMode): DgInstallMode {
  try{
    const doc=frame?.contentDocument;
    if(!doc||doc.location.origin!==window.location.origin)return fallback;
    if(/^\/ddnewwap\//.test(doc.location.pathname))return 'mobile';
    if(Array.from(doc.scripts||[]).some(script=>{try{return /^\/ddnewwap\//.test(new URL(script.src,doc.location.href).pathname);}catch{return false;}}))return 'mobile';
    if(/^\/ddnewpc\//.test(doc.location.pathname))return 'desktop';
  }catch{/* Unknown or inaccessible remains the requested mode. */}
  return fallback;
}

/** Existing same-origin foreground only; no cross-origin DOM access workaround. */
export function installDgFramePanel(frame: DgFrame, mode: DgInstallMode = 'desktop'): DgInstallResult {
  let win: any;
  let doc: Document | null;
  try {
    win = frame.contentWindow;
    doc = frame.contentDocument;
    if (!win || !doc) return 'cross-origin';
    if (doc.location.origin !== window.location.origin) return 'cross-origin';
    mode=dgFrameInstallMode(frame,mode);
    if (win.__DG_SINGLEPAGE__) return 'installed';
    if (!win.Laya?.stage?.getChildAt) return 'waiting';
    if (mode === 'mobile') {
      // Mounting the panel is separate from enabling native submission.  A
      // mobile stage may still be loading its MultiLobby/cards; show the
      // stopped/waiting panel now, while the console's card scan remains empty.
      // PC-compatible or the exact evidenced V3.2.9 mobile native builder is
      // still required before any native submission can be selected.
      const probe = inspectDgMobileNativeSurface(win);
      if (probe.readiness === 'unverified-packet-builder') return 'blocked';
      // waiting-stage/waiting-multi-table and compatible all continue to the
      // injection below. No verified card means the console cannot send.
    }
  } catch {
    return 'cross-origin';
  }
  try {
    const node = doc.createElement('script');
    node.textContent = DG_CONSOLE_SOURCE;
    doc.documentElement.appendChild(node);
    node.remove();
    return win.__DG_SINGLEPAGE__ ? 'installed' : 'blocked';
  } catch {
    return 'blocked';
  }
}

/** Read-only Mobile-mode gate. No Laya event, socket method, or native UI is invoked. */
export function dgFrameMobileProbe(frame: DgFrame | null): DgMobileNativeProbe | null {
  if (!frame) return null;
  try {
    if (!frame.contentDocument || frame.contentDocument.location.origin !== window.location.origin) return null;
    return inspectDgMobileNativeSurface(frame.contentWindow);
  } catch { return null; }
}

/**
 * Bounded next-step handoff when the Mobile builder fails the evidence gate.
 * This enumerates only script elements already present in the accessible
 * document; it does not fetch them or return page queries/inline bootstrap.
 */
export function exportDgFrameMobilePublicSources(frame: DgFrame | null): DgMobilePublicSourceManifest {
  if (!frame) return { version: 1, status: 'unavailable', scripts: [] };
  try {
    const doc = frame.contentDocument;
    if (!doc || doc.location.origin !== window.location.origin) return { version: 1, status: 'unavailable', scripts: [] };
    return exportDgMobileLoadedPublicScripts(doc);
  } catch { return { version: 1, status: 'unavailable', scripts: [] }; }
}

export function stopDgFramePanel(frame: DgFrame | null): void {
  try { frame?.contentWindow?.__DG_SINGLEPAGE__?.stop(); } catch { /* 已切換來源 */ }
}

export function dgFrameHasPending(frame: DgFrame | null): boolean {
  if (!frame) return false;
  try {
    if (!frame.contentDocument) return true; // Unknown is not a verified empty ledger.
    return !!frame.contentWindow?.__DG_SINGLEPAGE__?.status()?.pending?.length;
  } catch { return true; }
}

export function preserveDgFrameLedger(frame: DgFrame | null): void {
  try {
    const ledger = frame?.contentWindow?.__DG_SINGLEPAGE__?.exportLedger?.();
    if (ledger) sessionStorage.setItem('dg.only.last-ledger', JSON.stringify(ledger));
  } catch { /* Never clear a prior snapshot if the frame is inaccessible. */ }
}

export function dgFramePanelStatus(frame: DgFrame | null): { installed: boolean; connected: boolean; selected: number } {
  try {
    const agent = frame?.contentWindow?.__DG_SINGLEPAGE__;
    if (!agent) return { installed: false, connected: false, selected: 0 };
    const state = agent.status();
    const tables = agent.diagnostics?.() ?? [];
    return { installed: true, connected: tables.length > 0, selected: state.selected?.length ?? 0 };
  } catch { return { installed: false, connected: false, selected: 0 }; }
}

export async function enterDgForeground(sessionId: string, gameUrl: string): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    const result = await fetch('/api/dg/proxy/enter', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId, gameUrl }),
      signal: controller.signal,
    });
    const data = await result.json();
    if (!result.ok || !data?.ok || typeof data.url !== 'string')
      throw new Error('DG 入口啟動失敗，請確認原平台授權與連線。');
    const url = new URL(data.url, window.location.origin);
    if (url.origin !== window.location.origin || !/^\/ddnew(?:pc|wap)\//.test(url.pathname))
      throw new Error('DG 入口回傳非預期來源，未載入遊戲。');
    return url.pathname + url.search + url.hash;
  } catch (error: any) {
    if (error?.name === 'AbortError') throw new Error('DG 入口逾時，請重試。');
    throw error;
  } finally { clearTimeout(timer); }
}
