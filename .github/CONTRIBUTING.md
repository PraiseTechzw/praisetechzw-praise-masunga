# Contributing to PraiseTechzw

Thanks for your interest in contributing to the [PraiseTechzw](https://github.com/PraiseTechzw) portfolio! This is Praise Masunga's personal portfolio site built with React, Vite, Tailwind CSS, and framer-motion.

## Code of Conduct

Please be respectful and inclusive in issues, pull requests, and discussions. Harassment, spam, and disrespectful behavior will not be tolerated.

## Getting Started

### Prerequisites

- Node.js (bun recommended)

### Install dependencies

```bash
# With bun
bun install

# Or with npm
npm install
```

### Run the development server

```bash
bun run dev
```

The site runs on `http://localhost:3000`.

### Type check

```bash
bun run lint
# (runs `tsc --noEmit`)
```

### Build for production

```bash
bun run build
```

## How to Contribute

1. **Fork** the repository and create your branch from `main`.
2. **Create an issue** first to discuss the change you want to make (bug report or feature request).
3. **Make your changes** in a clearly named branch, e.g. `fix/nav-scroll` or `feature/hero-animation`.
4. **Run the checks** above (`bun run dev`, `bun run lint`) to make sure everything works.
5. **Open a pull request** against `main` using the pull request template.
6. **Keep PRs small and focused** — one logical change per PR.

## Project Structure

```
src/
  components/   # React UI components (Hero, Navbar, ProjectsSection, PortfolioModals, ...)
  data/         # portfolio.ts — projects, tech stack, timeline, social links
  utils/        # sound.ts — tactile UI sound helpers
  assets/images/# Project screenshots and cover images
index.html
vite.config.ts
tailwind.config.ts  (if present)
```

## Screenshots & Assets

When changing the UI or adding a project, update `src/data/portfolio.ts` and place any new screenshots in `src/assets/images/`. Reference them via `coverImage` in the project entry.

## Submitting Issues

Use the issue templates under `.github/ISSUE_TEMPLATE/`:
- 🐛 Bug Report
- ✨ Feature Request

Please fill out all required fields so we can triage quickly.

## License

By contributing, you agree that your contributions will be licensed under the repository's LICENSE.

## Contact

- Email: praisetechzw@gmail.com
- LinkedIn: https://www.linkedin.com/in/praisemasunga/
- GitHub: https://github.com/PraiseTechzw
- Portfolio: https://praisetech.tech
