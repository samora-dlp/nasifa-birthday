# Customizing Photos & Music

1. **Background Music**
   - Drop your MP3 file at: `public/assets/music/romantic.mp3`
   - The website checks `/assets/music/romantic.mp3` automatically and uses a soft built-in instrumental fallback whenever no custom file is present.

2. **Replacing Gallery Photos**
   - Place your personal photos inside `public/assets/photos/` (for example `public/assets/photos/memory-01.jpg`).
   - Open `src/data/birthdayContent.ts` and update the `image` field on any of the 8 memory items inside `birthdayContent.memories.items`:
     ```ts
     image: '/assets/photos/memory-01.jpg',
     ```
   - You can also update any timeline chapter title, date label, or note directly inside `birthdayContent.story.chapters` in `src/data/birthdayContent.ts`.
