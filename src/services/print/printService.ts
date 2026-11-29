/**
 * @fileOverview Centralized Global Print Service for YEBFA School Manager.
 * Manages document print jobs and executes canonical browser printing in one centralized location.
 * Components must NOT call window.print() directly; they must dispatch print jobs through this service.
 */

export type PrintDocumentType =
  | "profit-loss"
  | "report-card"
  | "invoice"
  | "invoice-ledger"
  | "receipt"
  | "payslip"
  | "analytics"
  | "timetable"
  | "id-cards"
  | "lesson-pack"
  | "attendance"
  | "exam-sheet"
  | "general";

export interface PrintJob<T = any> {
  id: string;
  type: PrintDocumentType;
  title: string;
  data: T;
  createdAt: number;
}

export interface PrintExecutionResult {
  status: "printed" | "blocked" | "unavailable";
  jobId?: string;
}

type PrintJobListener = (job: PrintJob | null) => void;

/**
 * Waits for two animation frames so React commits and browser layout settle.
 */
export async function waitForRenderFrames(): Promise<void> {
  if (typeof window === "undefined") return;
  if (typeof window.requestAnimationFrame !== "function") {
    await new Promise((resolve) => setTimeout(resolve, 50));
    return;
  }
  await new Promise<void>((resolve) => {
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => resolve());
    });
  });
}

/**
 * Waits for all images inside a root container to load or error, bounded by timeoutMs.
 */
export async function waitForImagesToLoad(
  root: ParentNode | null,
  timeoutMs = 2500
): Promise<void> {
  if (!root || typeof window === "undefined") return;
  const images = Array.from(root.querySelectorAll("img"));
  if (images.length === 0) return;

  const imagePromises = images.map((img) => {
    if (img.complete) {
      if (typeof img.decode === "function") {
        return img.decode().catch(() => undefined);
      }
      return Promise.resolve();
    }
    return new Promise<void>((resolve) => {
      const done = () => {
        img.removeEventListener("load", done);
        img.removeEventListener("error", done);
        resolve();
      };
      img.addEventListener("load", done, { once: true });
      img.addEventListener("error", done, { once: true });
    });
  });

  await Promise.race([
    Promise.all(imagePromises),
    new Promise<void>((resolve) => setTimeout(resolve, timeoutMs)),
  ]);
}

/**
 * Waits for document fonts to be ready, bounded by timeoutMs.
 */
export async function waitForFontsReady(timeoutMs = 1000): Promise<void> {
  if (typeof document === "undefined" || !(document as any).fonts?.ready) return;
  try {
    await Promise.race([
      (document as any).fonts.ready,
      new Promise<void>((resolve) => setTimeout(resolve, timeoutMs)),
    ]);
  } catch {
    // Ignore font loading errors
  }
}

class PrintService {
  private activeJob: PrintJob | null = null;
  private listeners: Set<PrintJobListener> = new Set();
  private isPrinting = false;
  private cleanupTimer: ReturnType<typeof setTimeout> | null = null;

  /**
   * Subscribe to active print job state changes (used by GlobalPrintPortal).
   */
  public subscribe(listener: PrintJobListener): () => void {
    this.listeners.add(listener);
    listener(this.activeJob);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /**
   * Get currently active print job.
   */
  public getActiveJob(): PrintJob | null {
    return this.activeJob;
  }

  /**
   * Check whether a print job is currently active.
   */
  public isJobInProgress(): boolean {
    return this.isPrinting;
  }

  /**
   * Dispatches and prints a document through the centralized Global Print Architecture.
   * This is the only authorized location where canonical window.print() is invoked for documents.
   */
  public async printDocument<T = any>(options: {
    type: PrintDocumentType;
    title: string;
    data: T;
  }): Promise<PrintExecutionResult> {
    if (typeof window === "undefined" || typeof document === "undefined") {
      console.error("[PrintService] Print service invoked in non-browser environment.");
      return { status: "unavailable" };
    }

    if (!options || !options.type || options.data === undefined || options.data === null) {
      throw new Error("Cannot print: missing document type or report data.");
    }

    if (this.isPrinting) {
      console.warn("[PrintService] A print job is already in progress.");
      return { status: "blocked" };
    }

    this.isPrinting = true;
    if (this.cleanupTimer) {
      clearTimeout(this.cleanupTimer);
      this.cleanupTimer = null;
    }

    const job: PrintJob<T> = {
      id: `print_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`,
      type: options.type,
      title: options.title,
      data: options.data,
      createdAt: Date.now(),
    };

    const originalTitle = document.title;
    let cleanedUp = false;

    const cleanup = () => {
      if (cleanedUp) return;
      cleanedUp = true;
      if (this.cleanupTimer) {
        clearTimeout(this.cleanupTimer);
        this.cleanupTimer = null;
      }
      window.removeEventListener("afterprint", cleanup);
      document.title = originalTitle;
      document.body.removeAttribute("data-printing");
      document.body.removeAttribute("data-print-type");
      this.activeJob = null;
      this.isPrinting = false;
      this.notifyListeners();
    };

    try {
      document.body.setAttribute("data-printing", "true");
      document.body.setAttribute("data-print-type", options.type);

      this.activeJob = job;
      this.notifyListeners();

      // Wait for React to commit the print document into #global-print-portal
      await waitForRenderFrames();
      await new Promise((resolve) => setTimeout(resolve, 60));

      const portalEl = document.getElementById("global-print-portal");
      if (!portalEl || portalEl.childElementCount === 0) {
        throw new Error(`Printable document template for "${options.type}" failed to render.`);
      }

      // Ensure school logos, student photos, and web fonts have loaded before printing
      await Promise.all([
        waitForImagesToLoad(portalEl, 2500),
        waitForFontsReady(1000),
      ]);

      // One more frame after images settle
      await waitForRenderFrames();

      if (options.title) {
        document.title = options.title;
      }

      let beforePrintFired = false;
      const onBeforePrint = () => {
        beforePrintFired = true;
      };
      window.addEventListener("beforeprint", onBeforePrint, { once: true });
      window.addEventListener("afterprint", cleanup, { once: true });

      // Safety fallback in case the browser/webview does not emit afterprint
      this.cleanupTimer = setTimeout(cleanup, 15000);

      try {
        window.print();
      } catch (printErr) {
        window.removeEventListener("beforeprint", onBeforePrint);
        cleanup();
        throw printErr;
      }

      window.removeEventListener("beforeprint", onBeforePrint);

      // Detect if running in a sandboxed iframe where window.print() was silently blocked
      const inIframe = (() => {
        try {
          return window.self !== window.top;
        } catch {
          return true;
        }
      })();

      if (inIframe && !beforePrintFired) {
        // Leave cleanup scheduled shortly if blocked so state recovers cleanly
        if (this.cleanupTimer) {
          clearTimeout(this.cleanupTimer);
        }
        this.cleanupTimer = setTimeout(cleanup, 300);
        return { status: "blocked", jobId: job.id };
      }

      // If afterprint already fired synchronously (some browsers), cleanup is done;
      // otherwise allow a short window after synchronous window.print() returns in case afterprint fires asynchronously.
      if (!cleanedUp) {
        if (this.cleanupTimer) {
          clearTimeout(this.cleanupTimer);
        }
        this.cleanupTimer = setTimeout(cleanup, 1500);
      }

      return { status: "printed", jobId: job.id };
    } catch (error) {
      console.error("[PrintService] Error during print execution:", error);
      cleanup();
      throw error;
    }
  }

  /**
   * Manually clear any active job and reset print state.
   */
  public clearActiveJob(): void {
    if (this.cleanupTimer) {
      clearTimeout(this.cleanupTimer);
      this.cleanupTimer = null;
    }
    if (typeof document !== "undefined") {
      document.body.removeAttribute("data-printing");
      document.body.removeAttribute("data-print-type");
    }
    this.activeJob = null;
    this.isPrinting = false;
    this.notifyListeners();
  }

  private notifyListeners(): void {
    this.listeners.forEach((listener) => {
      try {
        listener(this.activeJob);
      } catch (err) {
        console.error("[PrintService] Error in print listener:", err);
      }
    });
  }
}

export const printService = new PrintService();
