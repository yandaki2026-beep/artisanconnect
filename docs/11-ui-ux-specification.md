# ArtisanConnect — UI/UX Specification

| Field | Value |
|---|---|
| **Project Name** | ArtisanConnect |
| **Document Title** | UI/UX Specification |
| **Document ID** | AC-DOC-011 |
| **Version** | 0.1 |
| **Status** | Draft |
| **Prepared By** | UI Lead |

---

## 1. Design System and Aesthetics

ArtisanConnect will employ a rich, vibrant, and highly premium aesthetic to wow users and overcome the typical "barebones MVP" feel, per PROMPT 0 requirements.

### 1.1 Color Palette
- **Primary**: Vibrant Indigo (`#4F46E5` / Tailwind `indigo-600`) — used for primary actions, branding.
- **Secondary**: Emerald Green (`#10B981` / Tailwind `emerald-500`) — used for success states, verification badges.
- **Background**: Soft Gray (`#F9FAFB` / Tailwind `gray-50`) and Pure White (`#FFFFFF`).
- **Dark Mode**: Sleek Slate (`#0F172A` / Tailwind `slate-900`) background with Indigo accents.

### 1.2 Typography
- **Primary Font**: `Inter` or `Outfit` (Google Fonts). Clean, highly legible sans-serif for UI.
- **Headings**: Semi-bold to bold weights for hierarchy.

### 1.3 Micro-Interactions & Glassmorphism
- Subtle hover states on artisan cards (slight lift, shadow increase).
- Smooth transitions (`transition-all duration-300`) on buttons.
- Occasional use of glassmorphism (translucent backgrounds with backdrop-blur) for sticky navbars and modal overlays.

## 2. Core Layouts

### 2.1 Public Pages (Home, Search)
- **Header**: Logo, Search Bar, Login/Register buttons. Sticky on scroll.
- **Hero Section**: High quality imagery, clear value proposition, quick category selector.
- **Grid Layout**: Responsive grid for artisan cards (1 column on mobile, 3-4 on desktop).

### 2.2 Dashboards (Customer, Artisan)
- **Sidebar Navigation**: Desktop sidebar, mobile bottom tab-bar.
- **Data Tables/Lists**: For booking history and requests. Emphasize status badges (e.g., PENDING in yellow, COMPLETED in green).

## 3. Responsive Strategy
- **Mobile First**: All layouts designed for 320px width first.
- **Breakpoints**: Standard Tailwind breakpoints (`sm: 640px`, `md: 768px`, `lg: 1024px`).
- **Touch Targets**: Minimum 44x44px.

---
*End of UI/UX Specification*
