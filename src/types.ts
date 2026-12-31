export type ItemKind = 'note' | 'prompt';
export type Tab = 'all' | ItemKind;

export interface Item {
  id: string;
  kind: ItemKind;
  title: string;
  content: string;
  category: string;
  subcategory: string;
  tags: string[];
  color: string;
  icon: string;
  pinned: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface EditorState {
  id: string | null;
  kind: ItemKind;
  title: string;
  content: string;
  category: string;
  subcategory: string;
  tags: string;
  color: string;
  icon: string;
}
