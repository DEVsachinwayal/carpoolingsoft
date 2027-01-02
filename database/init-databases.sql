-- YATRIO PostgreSQL / PostGIS database initialization
-- Creates one isolated database per stateful microservice.

CREATE DATABASE yatrio_users;
CREATE DATABASE yatrio_rides;
CREATE DATABASE yatrio_bookings;
CREATE DATABASE yatrio_comms;

-- Enable PostGIS in the ride-service database for spatial/route queries.
\connect yatrio_rides;
CREATE EXTENSION IF NOT EXISTS postgis;
