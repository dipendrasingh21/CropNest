# CropNest Mobile App - Role-Based UI

Multi-role web interface for CropNest platform users (Farmer, Buyer, Transporter, Storage Owner, FPO).

**Port:** 5174

## Features

- Role-based access control (Farmer, Buyer, Transporter, Storage Owner, FPO)
- Demo authentication (development only)
- Role-specific dashboards and workflows
- Responsive mobile-first design

## Demo Accounts

```
FARMER:
  Username: farmer_user
  Email: ramesh@cropnest.demo
  Phone: +91 98765 43210
  Password: demo1234
  Login ID: CN-100001

BUYER:
  Username: buyer_user
  Email: anil@cropnest.demo
  Phone: +91 98190 22145
  Password: demo1234
  Login ID: CN-200001

TRANSPORTER:
  Username: transport_user
  Email: deepak@cropnest.demo
  Phone: +91 98370 55420
  Password: demo1234
  Login ID: CN-300001

STORAGE_OWNER:
  Username: storage_user
  Email: rakesh@cropnest.demo
  Phone: +91 98970 11238
  Password: demo1234
  Login ID: CN-400001

FPO:
  Username: fpo_user
  Email: vikram@cropnest.demo
  Phone: +91 99270 88431
  Password: demo1234
  Login ID: CN-500001
```

## Development

```bash
# Install dependencies (from workspace root or here)
npm install

# Run dev server on port 5174
npm run dev

# Build for production
npm run build

# Type checking
npm run typecheck

# Preview production build
npm run preview
```

## ⚠️ DEMO MODE

This UI is currently in **demo mode** and does not connect to the backend API. It uses mock data for testing and development only.

**Demo auth guard:** Demo authentication and stored demo sessions are disabled in production builds.

## Important Notes

- Each role has access to only its own pages and workflows
- Admin accounts are **not** allowed in this UI
- Backend API integration will be added in a future phase
- Currently uses demo accounts only; real authentication comes later

## From Root Workspace

```bash
npm run dev --workspace=@scs/mobile-app
npm run build --workspace=@scs/mobile-app
npm run typecheck --workspace=@scs/mobile-app
```
