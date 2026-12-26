# Muhammad Nauman, portfolio

One 3D object made of 16,384 pieces runs through the whole page. It starts as your real photo, shown in full colour. The photo breaks into pieces when you press and hold, and the pieces reassemble into each project as you scroll.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Work on the site at http://localhost:3000 |
| `npm run build`, then `npm start` | Production version |
| `npm run lint`, `npm run typecheck` | Code checks |
| `npm run test:browser` | After a build, tests the site in installed Chrome at desktop, tablet and phone sizes |

## Change the content

- **Text, projects, skills, timeline, links:** `lib/content.ts`
- **Portrait:** replace `assets/portrait.jpeg` (plain white background), then run `python scripts/make_portrait.py` (needs Pillow and NumPy). It cuts out the background and makes the pieces; the face itself is not altered
- **Résumé:** replace `public/muhammad-nauman-resume.pdf`
- **Colours and type:** the top of `app/globals.css`, and `components/world/pieces-material.ts` for the 3D colours
- **Contact form email:** copy `.env.example` to `.env.local` and fill it in

To give a new project its own shape, add a function in `lib/shapes.ts`, list it in `SHAPES`, and set its position in `components/world/poses.ts`. Then run the site and `node scripts/make-stills.mjs http://localhost:3000` after adding the pose name to that script.

## How it is put together

| Part | Where |
| --- | --- |
| The pieces: shapes, shader, scroll positions | `lib/shapes.ts`, `components/world/` |
| Break and rebuild spring, pointer tracking, cursor ring | `lib/stage.ts`, `components/break-control.tsx` |
| Skill wall with physics | `components/world/wall.tsx` |
| Sideways timeline | `components/path.tsx` |
| Contact form and its endpoint | `components/contact.tsx`, `app/api/contact/route.ts` |

Visitors without WebGL, or who prefer reduced motion, get still images and the same content. The 3D stops drawing while other sections cover it, and drops its effects if the device struggles.

## Libraries

| Library | Used for |
| --- | --- |
| `three`, `@react-three/fiber`, `@react-three/drei` | The 3D world and its performance monitor |
| `@react-three/postprocessing`, `postprocessing` | Glow, and colour splitting while things break |
| `@react-three/rapier` | Physics for the skill wall |
| `maath` | Smoothed movement |
| `gsap`, `@gsap/react` | Scroll animation, text reveals, magnetic buttons |
| `lenis` | Smooth scrolling |
| `motion` | The moving marker in the menu |
| `tailwindcss` | Styling |
| `playwright` (dev) | Browser tests |

Keep `three` on 0.187 (`postprocessing` does not support 0.188 yet), React below 19.4 (a React Three Fiber limit), TypeScript on 6.0 and ESLint on 9.

The contact endpoint limits repeats in memory, per server process. If the site gets busy on a serverless host, use a shared limiter.
