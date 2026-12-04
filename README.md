# HostelCare — Digital Hostel Complaint Management System
**Anna Adarsh Girls Hostel** | *Raise. Track. Resolve.*

## Setup & Run
1. Install all dependencies:
   ```bash
   npm run install:all
   ```
2. (Optional) Place a clean real building photo at `client/public/images/hostel-building.jpg`.
3. Seed the database (auto-runs on first start, or reset anytime):
   ```bash
   npm run seed
   ```
4. Start both backend (`http://localhost:5000`) and frontend (`http://localhost:5173`):
   ```bash
   npm run dev
   ```
   > **Tip for Escalation Demo**: Set `ESCALATION_UNIT=minutes`, `WARDEN_ESCALATION_AFTER=1`, `DEPUTY_ESCALATION_AFTER=2` in `.env` and restart the server.

## Credentials Table
| Role | Name | User ID | Password |
| :--- | :--- | :--- | :--- |
| Admin | Warden | `warden01` | `Warden@123` |
| Admin | Deputy Warden | `deputy01` | `Deputy@123` |
| Staff | Maintenance Staff 1 | `staff01` | `Staff@123` |
| Staff | Maintenance Staff 2 | `staff02` | `Staff@123` |
| Staff | Maintenance Staff 3 | `staff03` | `Staff@123` |
| Student | Minka Fathima | `727624BCA120` | `16072006` |
| Student | Aarthi | `727624BIT102` | `09052004` |
| Student | Harshinee | `727624BCS173` | `25032007` |
| Student | Muthu Lakshmi | `727624BIT106` | `24032007` |
| Student | Malini Priya | `727624BEC027` | `07082006` |
