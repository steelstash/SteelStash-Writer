export type SceneStatus = 'Idea' | 'Draft' | 'Revised' | 'Final';

export interface Scene {
  id: string;
    title: string;
      content: string;
        status: SceneStatus;
          synopsis: string; // Ready for our upcoming Corkboard view!
          }

          export interface Book {
            id: string;
              title: string;
                scenes: Scene[];
                }

                export interface World {
                  id: string;
                    name: string;
                      books: Book[];
                      }
                      