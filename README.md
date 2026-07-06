# EverHR Ledger – Web HotPocket Frontend

A modern React + TypeScript + Tailwind app for the "employee-management" Evernode HotPocket contract. It provides dashboards and workflows for departments, employees, leave, attendance, and payroll, with role-gated actions (HR/Admin, Manager, Employee).

## Features
- Connects to HotPocket via browser SDK; JSON message wire format
- Central typed API layer for all contract actions; real-time event subscriptions
- Role detection heuristics (canHR / isManager) to show/hide actions
- Pages:
  - Dashboard (KPIs + recent events)
  - Employees (list, filters; add/update/deactivate for HR)
  - Departments (HR)
  - Leave (submit/cancel; approve/reject for managers/HR)
  - Attendance (HR record single/batch; list; CSV export)
  - Payroll (HR generate/mark paid; employee my-payrolls)
- Mock mode for local preview without nodes

## Getting Started

1. Install dependencies

```bash
npm install
```

2. Configure environment

Create a `.env` file (pre-populated in this project):

```
VITE_MOCK_MODE=true
VITE_CONTRACT_URLS=wss://localhost:8081
```

- Set `VITE_MOCK_MODE=false` and `VITE_CONTRACT_URLS` to your cluster URLs to connect to real nodes.

3. Run dev server

```bash
npm run dev
```

Open the app and browse pages. In mock mode, data is simulated.

4. Build for production

```bash
npm run build
```

Serve the generated `dist/` with any static server.

## Contract Integration

- Requests: `{ Service: 'DEPARTMENT'|'EMPLOYEE'|'LEAVE'|'ATTENDANCE'|'PAYROLL'|'ABI'|'CLUSTER', Action: '...', data: {...} }`
- Success: `{ success: T, events?: any[] }`; Error: `{ error: { code, message } }`
- API methods are defined in `src/services/api-service.ts` and mirror the contract routes.
- Events: The contract attaches `events` arrays to write responses; `ContractService.subscribeToEvents` broadcasts them to the UI.

## Roles & Access

- The backend enforces roles per action. RBAC assignment endpoints are not exposed via the router; thus no role-edit UI is provided.
- The app probes capabilities by attempting read-protected actions to infer `canHR` and `isManager`.

## Notes

- Some operations (e.g., Leave.SubmitLeave) require the requestor to be the mapped employee account (isEmployeeSelf), enforced server-side.
- Departments endpoints require HR/Owner privileges. If you see 403 errors in the UI, your account lacks permission.

## Testing

- This project focuses on typed API coverage and UI flows. For end-to-end tests, run a HotPocket cluster with the contract deployed and exercise actions from each page.

## Folder Structure

- `src/services/contract-service.ts` – HotPocket client (connect, submit, events)
- `src/services/api-service.ts` – One method per backend action
- `src/types.ts` – Strongly typed backend models and action inputs
- `src/views/*` – Pages for domain features
- `src/Components/*` – Layout and shared components

## Troubleshooting

- HotPocket client not found: ensure the CDN `<script>` tags in index.html load before the app bundle.
- Connection fails: verify `VITE_CONTRACT_URLS` or run in mock mode.
- Permission denied (403): your connected account lacks roles for that action; contact the contract OWNER to grant roles.
