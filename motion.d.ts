/** Install once per .lia-design root. Invoke the returned function before removing it. */
export declare function installMotion(root: HTMLElement): () => void;

/** Delay and expansion are measured in milliseconds from the start of the operation. */
export declare function beginLoading(indicator: HTMLElement, options?: {
  region?: HTMLElement | null;
  signal?: AbortSignal;
  delay?: number;
  expandAfter?: number;
}): { finish(): void; dismiss(): void };
