# Concept Document: Client Portal & Field Service Manager (FSM)

## 1. Overview & Purpose
This project is a lightweight, extendable **Client Portal and Field Service Management (FSM)** platform designed for small service-based businesses (initially modeled around carpet sales and installation). 

Its primary goal is to replace fragmented communication (scattered texts, emails, and phone calls) and manual paperwork with a single, accessible web portal. The system bridges three distinct user groups—**Customers**, **Field Installers**, and **Business Owners**—while keeping the core experience minimal, fast, and easy to expand over time.

---

## 2. Core User Roles & Perspectives

* **Business Owner (Admin / Coordinator)**
  * **Goal:** Maintain complete visibility without micromanaging.
  * **Capabilities:** Creates and assigns jobs, monitors all customer-installer communication threads, sends private internal notes to installers, generates quotes, and issues invoices.
* **Field Installer (Technician / Crew)**
  * **Goal:** Know where to go, what to install, and quickly clarify on-site details.
  * **Capabilities:** Views assigned jobs and site details, communicates directly with customers regarding arrival times or installation questions, and receives internal guidance from the owner.
* **Customer (Client)**
  * **Goal:** Stay informed from estimate to installation without chasing updates.
  * **Capabilities:** Views project status, messages the installer and owner in one unified thread, reviews/approves quotes, and views/pays invoices.

---

## 3. Core Functional Pillars (MVP Scope)

### A. Job-Centric Organization
Everything in the platform revolves around a **Job** (e.g., *"Living Room & Hallway Carpet Install"*). Rather than managing loose contacts or disconnected chats, all messages, quotes, and invoices attach directly to a specific job record.

### B. Unified & Tiered Communication
Each job features a single chronological activity and messaging thread:
* **Shared Thread:** Visible to the Customer, assigned Installer, and Owner so everyone stays aligned on scheduling, material prep, and site access.
* **Internal Notes:** A visibility toggle allowing the Owner and Installer to share private context (e.g., subfloor notes, margin details, or material pickup instructions) hidden from the Customer.

### C. Quoting & Invoicing Lifecycle
A simple financial flow tied directly to the job:
* **Quotes:** Itemized estimates (materials, square footage, labor) sent to the customer for digital review and approval.
* **Invoices:** Final billing records generated once work is scheduled or completed, tracking payment status (`Draft`, `Sent`, `Paid`).

---

## 4. Design Principles & Non-Lock-In Architecture

To ensure the proof-of-concept (`cp.livive.net`) remains easy to build now and painless to evolve later, the system adheres to the following principles:

1. **Decoupled Presentation & Business Logic**
   * The user interface and backend API communicate over standard HTTP/JSON contracts. This keeps the frontend lightweight and ensures the backend can later support native mobile apps, SMS gateways, or third-party integrations without rewriting core business rules.
2. **Modular Domain Boundaries**
   * Core capabilities—**Identity/Roles**, **Jobs**, **Messaging**, and **Billing**—are modeled as independent modules. New features (such as photo uploads, calendar syncing, or payment processors) can be plugged into a job record without restructuring existing data.
3. **Progressive Enhancement Over Premature Complexity**
   * *Authentication:* Start with simple, low-friction access (e.g., magic links or basic session auth) before introducing complex OAuth or multi-tenant SSO.
   * *Real-Time Updates:* Begin with standard request/response or lightweight polling for messages, leaving room to upgrade to WebSockets or push notifications when volume demands it.
   * *Storage & Hosting:* Favor portable, single-node-friendly data storage and standard web protocols so the platform can run cleanly on minimal infrastructure and scale vertically or horizontally only when needed.

---

## 5. Future Extension Horizons (Post-MVP)
While intentionally excluded from the initial build to keep the surface area small, the data model accommodates future additions such as:
* **Media & Document Attachments:** Before/after installation photos, room measurement diagrams, and PDF receipts.
* **Automated Notifications:** SMS or email alerts when a new message arrives, a quote is approved, or an installer is en route.
* **Scheduling & Dispatching:** Calendar views, crew availability, and route planning.
* **Online Payment Processing:** Embedded card/ACH checkout links directly within the invoice view.
