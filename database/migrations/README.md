# Database Migrations

Normalized PostgreSQL schema migrations for Supabase / PostgreSQL will be added in Phase 3.

Planned tables:
1. `user_profiles`
2. `saved_locations`
3. `ride_searches`
4. `fare_comparisons`
5. `provider_quotes`
6. `provider_configurations`
7. `booking_redirects`
8. `user_preferences`
9. `admin_audit_logs`

All user-owned tables will enforce Row Level Security (`auth.uid() = user_id`), UUID primary keys, and foreign key constraints.
