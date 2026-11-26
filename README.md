# AWS Student Builder Group — VIT Bhopal

Welcome to the official repository for the **AWS Student Builder Group (SBG) VIT Bhopal** website.

The website features a bold, dark aesthetic inspired by poster/comic-verse design principles:
- **Palette**: Deep blacks (`#0a0a0a` / `#050505`), surface contrasts (`#111111`), white typography, and vibrant **Mauve** accents (`#8b5cf6`, `#a78bfa`, `#7c3aed`).
- **Typography**: Display headings powered by **Bebas Neue** with body text in **Montserrat**.
- **Dividers**: Custom SVG torn-paper edge dividers separating each section.
- **Textures**: Subtle noise and blueprint grid lines for tactile depth.
- **Club Assets**: 100% authentic AWS SBG VIT Bhopal media (videos, event photos, domain icons, and interactive team member maps).

---

## 🚀 Tech Stack

- **Framework**: [React 18](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/)
- **Bundler & Dev Server**: [Vite 5](https://vitejs.dev/)
- **Styling**: [Tailwind CSS 3](https://tailwindcss.com/) + Custom CSS
- **Fonts**: [Bebas Neue](https://fonts.google.com/specimen/Bebas+Neue) (Display) & [Montserrat](https://fonts.google.com/specimen/Montserrat) (Body) via Google Fonts

---

## 📁 Project Structure

```
awssbg-vitb/
├── src/
│   ├── assets/
│   │   ├── images/          # Club photos, event gallery, hero videos, and logo
│   │   └── services/        # 21 official AWS service logos (EC2, S3, Lambda, etc.)
│   ├── components/
│   │   ├── app.tsx          # Root application component and view routing
│   │   ├── DockNavbar.tsx   # Fixed floating dock navbar with mobile drawer
│   │   ├── homepage.tsx     # Homepage with hero, domains, gallery, events, & board
│   │   └── about.tsx        # Team page with interactive photo hotspot tooltips
│   ├── styles/
│   │   ├── homepage.css     # Homepage styles, torn edges, and animations
│   │   └── about.css        # Team page styling and hotspot tooltip styles
│   ├── utils/
│   │   └── assets.ts        # Vite glob asset resolver for images, videos & icons
│   ├── index.css            # Base Tailwind and global typography rules
│   ├── index.tsx            # React application entry point
│   └── vite-env.d.ts        # Vite environment type definitions
├── public/
│   └── manifest.json        # Web app manifest
├── index.html               # Main HTML document template
├── package.json             # Dependencies and scripts
├── tailwind.config.cjs      # Tailwind theme configuration
├── tsconfig.json            # TypeScript compiler configuration
└── vite.config.ts           # Vite bundler configuration
```

---

## 🛠️ Getting Started

### Prerequisites

Ensure you have [Node.js](https://nodejs.org/) (v18 or higher recommended) and `npm` installed.

### Installation

Clone the repository and install the dependencies:

```bash
git clone https://github.com/your-username/awssbg-vitb.git
cd awssbg-vitb
npm install
```

### Development Server

Start the local Vite development server:

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser to view the application.

### Type Checking

Run the TypeScript compiler to check for type errors:

```bash
npx tsc --noEmit
```

### Production Build

Build the project for production:

```bash
npm run build
```

The optimized assets will be generated in the `dist/` directory.

### Preview Production Build

Preview the production build locally:

```bash
npm run preview
```

---

## ✨ Features

- **Hero Section**: Background video playback (`Video-246.mp4`) with dark gradient overlays, glowing club badge, and bold Bebas Neue typography.
- **Torn Page Dividers**: Jagged SVG ripped paper transitions between every section.
- **Explore Domains**: 12 domain cards categorized across cloud infrastructure, machine learning, DevOps, cybersecurity, IoT, and more, complete with official AWS service chips.
- **Why Join SBG**: Highlights benefits of joining the community alongside a dynamic auto-scrolling photo gallery (`1.JPG` through `9.JPG`).
- **Events & Schedule**: Highlighted workshops and community sessions with featured AWS speakers.
- **Leadership Board**: Profiles of the core student board members with titles and roles.
- **Interactive Team Hotspots (Team Page)**: Visual team photo banners with interactive mouse-hover hotspots revealing individual member names and positions.
- **Contact & Socials**: Direct contact via official email (`aws@vitbhopal.ac.in`), LinkedIn, and Instagram.

---

## 🤝 Connect With Us

- **Email**: [aws@vitbhopal.ac.in](mailto:aws@vitbhopal.ac.in)
- **Instagram**: [@awscloudclub.vitb](https://www.instagram.com/awscloudclub.vitb)
- **LinkedIn**: [AWS Cloud Club - VIT Bhopal University](https://www.linkedin.com/company/aws-cloud-club-vitbhopaluniveristy/)

---

&copy; AWS Student Builder Group VIT Bhopal. Built for cloud enthusiasts.
