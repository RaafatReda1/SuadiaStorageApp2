-- WARNING: This schema is for context only and is not meant to be run.
-- Table order and constraints may not be valid for execution.

CREATE TABLE public.Boards (
  id bigint GENERATED ALWAYS AS IDENTITY NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  name text,
  color bigint,
  dimensions jsonb,
  CONSTRAINT Boards_pkey PRIMARY KEY (id),
  CONSTRAINT Boards_color_fkey FOREIGN KEY (color) REFERENCES public.Colors(id)
);
CREATE TABLE public.StockIn (
  id bigint GENERATED ALWAYS AS IDENTITY NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  board bigint,
  qty numeric,
  supplier bigint,
  cost double precision,
  selling_price double precision,
  CONSTRAINT StockIn_pkey PRIMARY KEY (id),
  CONSTRAINT StockIn_supplier_fkey FOREIGN KEY (supplier) REFERENCES public.Suppliers(id),
  CONSTRAINT StockIn_board_fkey FOREIGN KEY (board) REFERENCES public.Boards(id)
);
CREATE TABLE public.Colors (
  id bigint GENERATED ALWAYS AS IDENTITY NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  primary_name text,
  hash_type text,
  variants jsonb,
  CONSTRAINT Colors_pkey PRIMARY KEY (id)
);
CREATE TABLE public.Suppliers (
  id bigint GENERATED ALWAYS AS IDENTITY NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  name text,
  phone text,
  email text,
  notes text,
  CONSTRAINT Suppliers_pkey PRIMARY KEY (id)
);
CREATE TABLE public.Clients (
  id bigint GENERATED ALWAYS AS IDENTITY NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  name text,
  phone text,
  email text,
  notes text,
  CONSTRAINT Clients_pkey PRIMARY KEY (id)
);
CREATE TABLE public.StockOut (
  id bigint GENERATED ALWAYS AS IDENTITY NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  board bigint,
  is_partial boolean,
  cut_length double precision,
  qty numeric,
  client bigint,
  CONSTRAINT StockOut_pkey PRIMARY KEY (id),
  CONSTRAINT StockOut_board_fkey FOREIGN KEY (board) REFERENCES public.Boards(id),
  CONSTRAINT StockOut_client_fkey FOREIGN KEY (client) REFERENCES public.Clients(id)
);