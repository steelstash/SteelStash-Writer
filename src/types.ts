export type SceneStatus = 'Idea' | 'Draft' | 'Revised' | 'Final';

export type WikiCategory = 'Character' | 'Faction' | 'Location' | 'Lore';

export type WikiScope = 'World' | 'Series' | 'Book';

export interface WikiEntry {
  id: string;
  name: string;
  aliases: string;
  category: WikiCategory;
  scope: WikiScope;
  summary: string;
  details: string;
}

export interface Scene {
  id: string;
  title: string;
  content: string;
  status: SceneStatus;
  synopsis: string;
}

export interface Book {
  id: string;
  title: string;
  scenes: Scene[];
  wiki: WikiEntry[];
}

export interface Series {
  id: string;
  title: string;
  books: Book[];
  wiki: WikiEntry[];
}

export interface World {
  id: string;
  name: string;
  series: Series[];
  wiki: WikiEntry[];
}

export const statusColors: Record<SceneStatus, string> = {
  Idea: '#eab308',
  Draft: '#3b82f6',
  Revised: '#a855f7',
  Final: '#22c55e'
};

export const wikiCategoryColors: Record<WikiCategory, string> = {
  Character: '#f43f5e',
  Faction: '#f97316',
  Location: '#10b981',
  Lore: '#38bdf8'
};
