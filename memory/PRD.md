# Siyasebenza CV Services - Product Requirements Document

## Original Problem Statement
Build a professional landing page for Siyasebenza CV Services - a CV writing service based in KwaMashu, South Africa that helps people get jobs faster with professional CVs, LinkedIn profiles, and job applications.

**Key Requirements:**
- Showcase 4 service tiers (R30, R50, R80, R150)
- Display additional services/add-ons
- Show CV template examples
- Include order form that sends data to WhatsApp
- Professional design with green (#2C5F2D) and yellow (#FFB81C) brand colors
- Bilingual content (English & Zulu)

## User Personas
1. **Job Seekers** - People in KwaMashu looking for employment, need affordable CV services
2. **Fresh Graduates** - Matric/university graduates needing their first professional CV
3. **Career Changers** - Professionals wanting to upgrade their CV for better opportunities

## Architecture & Tech Stack
- **Frontend:** React with Tailwind CSS & Shadcn UI components
- **Backend:** FastAPI (not yet implemented)
- **Database:** MongoDB (not yet implemented)
- **Integration:** WhatsApp (form submission redirects to WhatsApp with formatted message)

## What's Been Implemented (Dec 2025)

### Frontend (Complete) ✅
- **Hero Section** - Professional header with CTA button, background image overlay
- **Trust Bar** - 4 key metrics (2 Hours delivery, 100% ATS optimized, R30+ pricing, Unlimited revisions)
- **Services Section** - 4 pricing tiers with detailed feature lists, "Most Popular" badge on Tier 2
- **Add-ons Section** - 4 additional services (Job Application Assistant, Interview Prep, Job Alerts, Reference Letters)
- **Templates Section** - 3 CV template showcases (Professional, Graduate, Trades)
- **How It Works** - 3-step process explanation
- **Order Form** - Complete form with all fields, WhatsApp integration
- **Footer** - Contact information, quick links
- **WhatsApp Floating Button** - Fixed position with pulse animation
- **Responsive Design** - Mobile-friendly layouts

### Styling & UX ✅
- Professional green/yellow color scheme
- Shadcn UI components (Card, Button, Badge, Input, Select, Textarea)
- Hover effects and transitions
- Smooth scrolling navigation
- Professional images from Unsplash/Pexels

### Current Functionality
- Form collects user information
- On submit, formats data into WhatsApp message
- Opens WhatsApp with pre-filled message to +27653670112
- All interactive elements work (buttons, form inputs, navigation)

## Prioritized Backlog

### P0 - Backend Development (Next Phase)
- [ ] Create MongoDB models for:
  - CV orders/submissions
  - Customer information
  - Order tracking
- [ ] Build API endpoints:
  - POST /api/orders - Store form submissions
  - GET /api/orders - Retrieve orders (admin)
  - GET /api/orders/:id - Get specific order
- [ ] Form submission handling with database storage
- [ ] Email notifications for new orders
- [ ] Admin dashboard basics

### P1 - Enhanced Features
- [ ] Payment integration (bank details display or payment gateway)
- [ ] Order status tracking system
- [ ] Automated WhatsApp notifications via API
- [ ] File upload for existing CVs
- [ ] Sample CV downloads

### P2 - Nice to Have
- [ ] Customer testimonials section
- [ ] Before/after CV examples
- [ ] Blog/tips section
- [ ] Multi-language toggle (English/Zulu)
- [ ] Analytics integration

## Next Tasks
1. Ask user if they want backend implementation
2. If yes, create backend API for form submission storage
3. Integrate frontend with backend APIs
4. Add order confirmation page
5. Test end-to-end flow

## Contact Configuration
- **WhatsApp:** +27653670112
- **Email:** Siyasebenza.careers@gmail.com
- **Service Area:** KwaMashu, Inanda, Ntuzuma

---
*Last Updated: December 2025*
