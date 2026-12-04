# cp.livive.net — Build report

**Generated:** 2026-12-04T23:46:36Z

## Build

| Key | Value |
|---|---|
| Commit SHA | `2bcf1ee7b671356ec2b03e0b22bac1472f47e02c` |
| Branch / ref | `refs/heads/main` |
| Run ID | `47449177332` |
| Run number | `1` |
| Actor | `jpeckenpaugh` |
| Node version | `v22.23.5` |
| Python version | `3.12.16` |
| Timestamp | `2026-12-04T23:46:36Z` |

## Test results

**8 passed, 0 failed, 0 errored, 0 skipped (8 total) in 0.97s**

| Status | Test | Duration (s) |
|---|---|---|
| passed | `tests.test_lifecycle::test_full_lifecycle` | 0.487 |
| passed | `tests.test_security::test_bad_login_401` | 0.060 |
| passed | `tests.test_security::test_duplicate_email_signup_409` | 0.056 |
| passed | `tests.test_security::test_post_users_by_customer_403` | 0.211 |
| passed | `tests.test_security::test_post_users_role_admin_400` | 0.003 |
| passed | `tests.test_security::test_internal_message_by_customer_403` | 0.002 |
| passed | `tests.test_security::test_non_get_without_csrf_403` | 0.006 |
| passed | `tests.test_security::test_technician_sees_only_assigned_jobs` | 0.115 |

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

---

Published to [GitHub Pages](https://lok.livive.net/cp-livive-net/latest/).
