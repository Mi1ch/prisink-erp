#!/bin/bash
# Creates the restricted application role on first container start.
# Grants on tables are applied by the RLS migration.
set -euo pipefail
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<-EOSQL
  DO \$\$
  BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'erp_app') THEN
      CREATE ROLE erp_app LOGIN PASSWORD '${ERP_APP_DB_PASSWORD}' NOSUPERUSER NOBYPASSRLS;
    END IF;
  END
  \$\$;
EOSQL
