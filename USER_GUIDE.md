# Karuthal Care — Simple User Guide

Welcome to the **Karuthal Care Home Nurse & Ambulance Service** software guide.
This guide explains every feature in simple, everyday steps.

---

## 1. Logging In (Admin Access)

1. Open the website in your browser (for example: `http://localhost:8000`).
2. Click **Admin** in the top-right corner (or go to `/login`).
3. Sign in with:
   - **Email**: `admin@karuthalcare.com`
   - **Password**: `password`
4. You will land on the **Executive Dashboard**.

> Tip: You can also click **User Guide (Help)** in the left sidebar at any time while logged in.

---

## 2. Understanding the Left Sidebar Menu

| Menu Item | What It Is Used For |
| --- | --- |
| **Executive Dashboard** | Daily overview: Active patients, office revenue, pending customer dues, pending nurse salaries, monthly chart. |
| **Duty & Booking Ledger** | Your main digital register book. Add bookings, rotate/handover nurses, record payments, filter by month, print, or export CSV. |
| **Accounting Cashbook** | Full list of every Cash, GPay, and Bank Transfer entry (Inflows `+` and Outflows `-`). |
| **Staff & Nurse Directory** | Phone numbers, districts, roles, total duties, and earnings of all nurses & bystanders. |
| **Patients & Bystanders** | Patient details, care category, medical notes, and multiple family contact numbers. |
| **Website Leads / Inquiries** | Requests submitted by visitors from your public website. Call, WhatsApp, or convert to a booking in 1 click. |
| **User Guide (Help)** | Built-in quick manual inside the admin panel. |

---

## 3. Daily Tasks Step-by-Step

### Task A: Create a New Duty Booking
1. Click **Duty & Booking Ledger** ➔ **New Duty Booking** (top right).
2. Fill in **Patient Details** (Name, Gender, Age).
3. Fill in **Bystander Contacts** (Name, Primary Mobile, Alternate Phone).
4. Fill in **Location & Duty Details** (Hospital Duty or Home Care, Hospital/Address, Ward, C/O referrer, Start Date).
5. Select the **Staff Nurse**, enter **Duty Duration** (e.g. `28 days` or `8 1/5 days`), **Total Bill**, **Office Fee**, **Customer Advance**, and **Staff Salary**.
6. Click **Save & Record in Ledger**.

### Task B: Handover / Replace a Nurse on an Ongoing Case
When one nurse finishes their duty (e.g., after 11 days) and a new nurse takes over:
1. Go to **Duty & Booking Ledger** and find the patient row.
2. Click the blue **Shift** button on that row.
3. Choose the replacement nurse, set **Duty In Date & Time**, **Days**, and **Shift Salary**.
4. Keep **"Automatically mark previous active nurse shift as Handed Over"** checked.
5. Click **Add Handover Shift**.

> To edit or close a shift later (for example, entering the exact Duty Out time or marking it Completed), click the down arrow (`⌄`) on the patient row and click **Edit / Close** on that shift card.

### Task C: Record a Customer Payment or Staff Advance / Salary Settlement
1. Find the patient row in **Duty & Booking Ledger**.
2. Click the green **Pay** button.
3. Choose the **Transaction Type**:
   - **Customer Balance Payment** or **Customer Advance** (Money received `+`)
   - **Staff Advance Cash** or **Staff Salary Settlement / Closed** (Money paid out `-`)
   - **Food Allowance**
4. Click **Fill Customer Due** or **Fill Staff Due** if you want the remaining balance filled in automatically.
5. Select **Cash**, **Google Pay (GPay)**, or **Bank Transfer**, add a note if needed, and click **Record Transaction**.

### Task D: Edit a Booking or Mark Duty Completed
1. Click the pencil (**Edit**) icon on any row in **Duty & Booking Ledger**.
2. Change status to **Completed** when the patient is discharged / home duty finishes (or **Cancelled** if cancelled).
3. You can also update ward, phone numbers, total bill, office fee, or delete an accidental entry.

### Task E: Convert a Website Inquiry into a Booking
1. Open **Website Leads / Inquiries** (a red badge shows new leads).
2. Call or WhatsApp the customer directly from the card.
3. Once confirmed, click **Convert to Duty Booking**.
4. The form opens pre-filled with their details — pick a nurse and click **Confirm & Create Duty Booking**.

### Task F: Print Register or Download Excel (CSV)
- In **Duty & Booking Ledger** or **Accounting Cashbook**, filter by Month, Care Type, or Payment Method.
- Click **Print** for a clean printable register sheet.
- Click **Export CSV** to download a file that opens directly in Microsoft Excel or Google Sheets.

---

## 4. Simple Meaning of Accounting Columns

- **Office Fee**: Agency commission earned by Karuthal Care.
- **Customer (Paid / Due)**: How much the patient's family has paid vs. how much is still pending to collect.
- **Staff (Paid / Due)**: Total nurse salary across all shifts vs. how much is still pending to pay the nurse.
- **Inflow (Credit `+`)**: Money coming into the office.
- **Outflow (Debit `-`)**: Money paid out to nurses or allowances.
