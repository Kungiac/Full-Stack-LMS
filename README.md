# Next.js Course Management System

A modern course management application built with Next.js 16, React 19, TypeScript, and PostgreSQL.

## Features

- 🔐 Login page with clean UI
- 📚 Courses page displaying all courses in a beautiful grid layout
- 🗄️ PostgreSQL database integration
- 🎨 Modern UI with Tailwind CSS
- ⚡ Fast and responsive

## Getting Started

### Prerequisites

- Node.js 18+ installed
- PostgreSQL database (Vercel Postgres, Supabase, or any PostgreSQL instance)

### Installation

1. Install dependencies:
```bash
npm install
```

2. Set up your environment variables in `.env.local`:
```env
# Database connection (use one of these)
POSTGRES_URL=your_postgres_connection_string
# OR
POSTGRES_URLx=your_postgres_connection_string
# OR
DATABASE_URL=your_postgres_connection_string
# OR (for Supabase direct connection)
SUPABASE_DB_URL=your_supabase_connection_string
```

3. Run database migrations (if not already done):
   - Execute `lib/migrations/001_create_course_tables.sql` to create tables
   - Execute `lib/migrations/002_data_creation.sql` to seed data

4. Start the development server:
```bash
npm run dev
```

5. Open [http://localhost:3000](http://localhost:3000) in your browser

## Project Structure

```
├── app/
│   ├── api/
│   │   └── courses/
│   │       └── route.ts      # API endpoint for courses
│   ├── courses/
│   │   └── page.tsx          # Courses display page
│   ├── login/
│   │   └── page.tsx          # Login page
│   └── page.tsx              # Home page (redirects to login)
├── lib/
│   ├── db.ts                 # Database connection utility
│   └── migrations/           # SQL migration files
└── package.json
```

## Database Schema

The application uses the following main tables:
- `course` - Stores course information
- `section` - Course sections
- `page` - Content pages
- `block` - Content blocks
- Junction tables for many-to-many relationships

## Tech Stack

- **Framework**: Next.js 16
- **UI Library**: React 19
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Database**: PostgreSQL (via `pg` package)
- **Database Options**: Vercel Postgres, Supabase, or any PostgreSQL instance

## Development

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint

## Notes

- The login page currently performs a simple redirect (authentication can be added later)
- The database connection supports multiple environment variable names for flexibility
- All API routes include proper error handling
