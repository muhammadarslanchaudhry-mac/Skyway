# SKYWAY: Air Travel Booking System

University project by M. Arsalan (Student ID 70209131).

SKYWAY is the frontend of a flight booking website built with React. It is a demonstration: fares are sample data, accounts are stored in your browser only, and no real bookings or payments are made.

## Current stage

Stage 1 is complete:

- Project setup with React, Vite, Tailwind CSS v4, React Router and Lucide icons
- Design system (colours, type, spacing, buttons and form styles) in `src/styles/global.css`
- Routes for every page, with a shared navbar and footer
- Finished homepage: hero, flight search form, popular destinations, featured offers, "Why choose SKYWAY" and footer
- Results page reads the search from the URL and lets you change it

The other pages have working routes and say what they will contain. They are built in Stage 2.

## Requirements

- Node.js 20.19 or newer (22 LTS recommended)
- npm 10 or newer

## Install and run

```bash
npm install
npm run dev
```

Open the address Vite prints, usually http://localhost:5173.

## Other commands

```bash
npm run build     # production build into dist/
npm run preview   # serve the production build at http://localhost:4173
npm run lint      # check the code with oxlint
```

## Project structure

```
skyway/
  index.html             Page shell, Inter font and meta tags
  vite.config.js         Vite with the React and Tailwind plugins
  vercel.json            Sends every URL to index.html so page links work on Vercel
  public/favicon.svg
  src/
    assets/              Local fallback illustration for photos
    components/          Navbar, Footer, FlightSearchForm, DestinationCard and shared pieces
    pages/               One file per route
    data/                flights.js (airports, cabins, offers) and destinations.js
    context/             AuthContext (demo login) and BookingContext (booking flow state)
    utils/               Price, date, image URL and search URL helpers
    styles/global.css    Tailwind import and SKYWAY design tokens
    App.jsx              Route list
    main.jsx             App entry point
```

## Routes

| Path | Page |
| --- | --- |
| `/` | Home |
| `/flights` | Flight search results |
| `/flights/:flightId` | Flight details |
| `/booking/passengers` | Passenger details |
| `/booking/payment` | Payment (simulated) |
| `/booking/confirmation` | Booking confirmation |
| `/login`, `/register` | Account pages |
| `/dashboard` | My Bookings |
| `/destinations`, `/about` | Information pages |
| anything else | 404 page |

## Tailwind CSS v4 note

This project uses Tailwind v4, which is set up differently from v3. There is no `tailwind.config.js` or `postcss.config.js`. The `@tailwindcss/vite` plugin in `vite.config.js` handles the build, and the brand colours are defined in the `@theme` block of `src/styles/global.css`. A token like `--color-navy-900` becomes classes like `bg-navy-900` and `text-navy-900`.

## Images

Photos come from Unsplash and load from their CDN at a size that suits each slot. If a photo cannot load, `SafeImage` shows a local illustration instead, so the layout never shows a broken image.
