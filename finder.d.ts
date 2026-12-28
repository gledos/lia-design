export interface FinderItem {
  title: string;
  href: string;
  category: string;
  tags: string[];
  summary: string;
}
export declare function createFinderIndex(items: FinderItem[]): (query: string) =>
  { items: FinderItem[]; terms: string[]; empty: boolean };
export declare function installFinder(dialog: HTMLDialogElement, items: FinderItem[], examples?: string[]): () => void;
