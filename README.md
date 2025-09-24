# Inbound Round-Robin Tracker

A professional lead distribution system for teams that ensures fair allocation of inbound leads across team members.

## Features

### Core Functionality
- **Separate Round-Robin Rotations**: Independent tracking for "Handraiser" and "General Enquiry" lead types
- **Team Management**: Add/remove team members dynamically
- **PTO Status Tracking**: Mark team members as unavailable to skip them in rotation
- **Manual Assignment Override**: Assign leads to specific team members when needed
- **Invalid Lead Handling**: Mark bad leads as invalid to maintain fair distribution

### Lead Tracking
- **Lead Source Tracking**: Record where each lead came from
- **Date Tracking**: Track both inbound date and assignment timestamp
- **History Log**: Complete audit trail of all assignments
- **Invalid Lead Section**: Separate tracking for leads marked as invalid

### Team Overview
- **Real-time Status**: See who's next for each lead type
- **Current Counts**: Track distribution across team members
- **Availability Status**: Visual indicators for PTO/Available status
- **Fair Distribution**: Automatic rotation ensures equal lead distribution

## How to Use

1. **Setup Team**: Add your team members using the "Manage Team" button
2. **Set Availability**: Toggle team members between "Available" and "PTO" status
3. **Assign Leads**: Select lead type and source, then assign to next person in rotation
4. **Handle Invalid Leads**: Mark bad leads as invalid using the X button in history
5. **Manual Override**: Use the "Assign To" dropdown to assign to specific team members
6. **Track Progress**: Monitor distribution fairness and assignment history

## Lead Types

- **Handraiser**: High-intent leads (separate rotation)
- **General Enquiry**: Standard inquiries (separate rotation)

Each lead type maintains its own round-robin sequence to ensure fair distribution within categories.

## Installation

1. Download the project files
2. Run `npm install` to install dependencies
3. Run `npm run dev` to start the development server
4. Open `http://localhost:3000` in your browser

## Deployment

Deploy to Vercel, Netlify, or any hosting platform that supports Next.js applications.

## Team Management

- Add unlimited team members
- Remove team members (minimum 1 required)
- Toggle PTO status to skip members in rotation
- Reset counts and history when needed

Built with Next.js, TypeScript, and Tailwind CSS for a professional, responsive experience.
