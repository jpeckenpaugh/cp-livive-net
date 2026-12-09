# cp.livive.net — Build report

**Generated:** 2026-12-09T03:55:30Z

## Build

| Key | Value |
|---|---|
| Commit SHA | `e8b9749330c2390ab7faff8e759b0cd1883e45db` |
| Branch / ref | `refs/heads/main` |
| Run ID | `48224444000` |
| Run number | `4` |
| Actor | `jpeckenpaugh` |
| Node version | `v22.23.5` |
| Python version | `3.12.16` |
| Timestamp | `2026-12-09T03:55:30Z` |

## Test results

**8 passed, 0 failed, 0 errored, 0 skipped (8 total) in 0.72s**

| Status | Test | Duration (s) |
|---|---|---|
| passed | `tests.test_lifecycle::test_full_lifecycle` | 0.321 |
| passed | `tests.test_security::test_bad_login_401` | 0.048 |
| passed | `tests.test_security::test_duplicate_email_signup_409` | 0.047 |
| passed | `tests.test_security::test_post_users_by_customer_403` | 0.171 |
| passed | `tests.test_security::test_post_users_role_admin_400` | 0.001 |
| passed | `tests.test_security::test_internal_message_by_customer_403` | 0.001 |
| passed | `tests.test_security::test_non_get_without_csrf_403` | 0.004 |
| passed | `tests.test_security::test_technician_sees_only_assigned_jobs` | 0.098 |

## Screenshots

### admin dashboard

![admin dashboard](screenshots/admin-dashboard.png)

### admin job detail

![admin job detail](screenshots/admin-job-detail.png)

### customer dashboard

![customer dashboard](screenshots/customer-dashboard.png)

### customer quote

![customer quote](screenshots/customer-quote.png)

### login

![login](screenshots/login.png)

### technician dashboard

![technician dashboard](screenshots/technician-dashboard.png)

## Text snapshots

_Plain-text DOM extraction, one snapshot per captured view._

### admin dashboard

~~~text
cp.livive.net — Client Portal
/admin

cp.livive.net
Admin Owner
Admin
Build report
Log out
Admin dashboard
New Job
TITLE
ADDRESS
DESCRIPTION
CUSTOMER
Select customer…
Client One (client1@cp.livive.net)
Client Two (client2@cp.livive.net)
Client Three (client3@cp.livive.net)
TECHNICIAN
Unassigned
Tech One (tech1@cp.livive.net)
Tech Two (tech2@cp.livive.net)
STATUS
pending
scheduled
in progress
completed
Create job
All jobs
Stair Runner Installation
789 Pine Road, Springfield
Pending
Client Three · Tech One
Dec 9, 2026, 03:55 AM
Bedroom Carpet Replacement
456 Oak Avenue, Springfield
Scheduled
Client Two · Tech Two
Dec 9, 2026, 03:55 AM
Living Room & Hallway Carpet Install
123 Maple Street, Springfield
In Progress
Client One · Tech One
Dec 9, 2026, 03:55 AM
~~~

### admin job detail

~~~text
cp.livive.net — Client Portal
/admin/jobs/1

cp.livive.net
Admin Owner
Admin
Build report
Log out
← Back to admin dashboard
Living Room & Hallway Carpet Install
In Progress

123 Maple Street, Springfield

Remove existing carpet and install new carpet in the living room and hallway, including disposal.

CUSTOMER
Client One (client1@cp.livive.net)
TECHNICIAN
Tech One (tech1@cp.livive.net)
CREATED
Dec 9, 2026, 03:55 AM
STATUS
pending
scheduled
in progress
completed
TECHNICIAN
Unassigned
Tech One
Tech Two
Save
Messages
Refresh
Client One
Dec 9, 2026, 03:55 AM

Hi! What time will the installer arrive on Monday?

Admin Owner
Dec 9, 2026, 03:55 AM

Tech One will arrive between 9 and 10am on Monday.

Admin Owner
Internal
Dec 9, 2026, 03:55 AM

Subfloor is uneven near the hallway — bring extra padding.

Tech One
Dec 9, 2026, 03:55 AM

On my way, ETA about 15 minutes.

Shared
Internal note
Send
Quote
Approved
DESCRIPTION	QTY	UNIT	UNIT PRICE	AMOUNT
Carpet — living room	180	sq ft	$3.50	$630.00
Carpet — hallway	60	sq ft	$3.50	$210.00
Installation labor	1	job	$450.00	$450.00
Total	$1,290.00
Invoice
Draft
DESCRIPTION	QTY	UNIT	UNIT PRICE	AMOUNT
Carpet — living room	180	sq ft	$3.50	$630.00
Carpet — hallway	60	sq ft	$3.50	$210.00
Installation labor	1	job	$450.00	$450.00
Total	$1,290.00
Status:
draft
sent
paid
~~~

### customer dashboard

~~~text
cp.livive.net — Client Portal
/customer

cp.livive.net
Client One
Customer
Log out
My jobs
Living Room & Hallway Carpet Install
123 Maple Street, Springfield
In Progress
Client One · Tech One
Dec 9, 2026, 03:55 AM
~~~

### customer quote

~~~text
cp.livive.net — Client Portal
/customer/jobs/1

cp.livive.net
Client One
Customer
Log out
← Back to customer dashboard
Living Room & Hallway Carpet Install
In Progress

123 Maple Street, Springfield

Remove existing carpet and install new carpet in the living room and hallway, including disposal.

CUSTOMER
Client One (client1@cp.livive.net)
TECHNICIAN
Tech One (tech1@cp.livive.net)
CREATED
Dec 9, 2026, 03:55 AM
Messages
Refresh
Client One
Dec 9, 2026, 03:55 AM

Hi! What time will the installer arrive on Monday?

Admin Owner
Dec 9, 2026, 03:55 AM

Tech One will arrive between 9 and 10am on Monday.

Tech One
Dec 9, 2026, 03:55 AM

On my way, ETA about 15 minutes.

Send
Quote
Approved
DESCRIPTION	QTY	UNIT	UNIT PRICE	AMOUNT
Carpet — living room	180	sq ft	$3.50	$630.00
Carpet — hallway	60	sq ft	$3.50	$210.00
Installation labor	1	job	$450.00	$450.00
Total	$1,290.00
Invoice
Draft
DESCRIPTION	QTY	UNIT	UNIT PRICE	AMOUNT
Carpet — living room	180	sq ft	$3.50	$630.00
Carpet — hallway	60	sq ft	$3.50	$210.00
Installation labor	1	job	$450.00	$450.00
Total	$1,290.00
~~~

### login

~~~text
cp.livive.net — Client Portal
/login

cp.livive.net

Client Portal & Field Service Manager

EMAIL
PASSWORD
Sign in
DEMO ACCOUNTS
Admin Owner
Tech One
Tech Two
Client One
Client Two
Client Three
~~~

### technician dashboard

~~~text
cp.livive.net — Client Portal
/technician

cp.livive.net
Tech One
Technician
Log out
Technician dashboard
My assigned jobs
Stair Runner Installation
789 Pine Road, Springfield
Pending
Client Three · Tech One
Dec 9, 2026, 03:55 AM
Living Room & Hallway Carpet Install
123 Maple Street, Springfield
In Progress
Client One · Tech One
Dec 9, 2026, 03:55 AM
~~~

---

Published to [GitHub Pages](https://lok.livive.net/cp-livive-net/latest/).
