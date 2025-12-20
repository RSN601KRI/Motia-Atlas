# MDWR Documentation

This directory contains the MDWR documentation site built with Astro.

## Development

```bash
cd docs
npm install
npm run dev
```

Visit `http://localhost:4321` to view the documentation.

## Build

```bash
npm run build
```

The built site will be in the `dist/` directory.

## Deploy

The documentation can be deployed to:

- **Vercel**: Connect your repository and deploy
- **Netlify**: Connect your repository and deploy
- **GitHub Pages**: Use GitHub Actions to deploy

### Vercel Deployment

1. Connect your repository to Vercel
2. Set build directory to `docs`
3. Build command: `cd docs && npm install && npm run build`
4. Output directory: `docs/dist`

### Netlify Deployment

1. Connect your repository to Netlify
2. Base directory: `docs`
3. Build command: `npm install && npm run build`
4. Publish directory: `dist`

## Structure

```
docs/
├── src/
│   ├── components/     # Reusable components
│   ├── layouts/        # Page layouts
│   ├── pages/          # Documentation pages
│   └── styles/         # Global styles
├── public/             # Static assets
├── astro.config.mjs    # Astro configuration
└── package.json        # Dependencies
```

## Adding Content

- Add new pages in `src/pages/`
- Use Markdown (`.md`) or Astro (`.astro`) files
- Use the `DocsLayout` for documentation pages
- Update `Sidebar.astro` to add navigation items

