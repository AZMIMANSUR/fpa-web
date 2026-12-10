CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE TABLE public."asset_attributes" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "asset_id" uuid NOT NULL,
  "attribute_id" uuid NOT NULL,
  "is_exist" boolean DEFAULT false,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now(),
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  CONSTRAINT "asset_attribute_pkey" PRIMARY KEY ("id")
);
CREATE TABLE public."asset_documents" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "asset_id" uuid NOT NULL,
  "file_name" character varying NOT NULL,
  "file_type" character varying NOT NULL,
  "file_size" numeric NOT NULL,
  "file_url" text,
  "status_id" uuid,
  "created_date" timestamp without time zone DEFAULT now(),
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  "bucket_id" character varying,
  "supabase_file_name" character varying,
  "document_type_id" uuid,
  "document_number" character varying,
  "expiration_date" timestamp without time zone,
  "created_by" uuid,
  CONSTRAINT "asset_documents_pkey" PRIMARY KEY ("id")
);
CREATE TABLE public."asset_images" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "asset_id" uuid NOT NULL,
  "file_name" character varying NOT NULL,
  "file_type" character varying NOT NULL,
  "file_size" numeric NOT NULL,
  "file_url" text,
  "status_id" uuid,
  "created_date" timestamp without time zone DEFAULT now(),
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  "bucket_id" character varying,
  "supabase_file_name" character varying,
  "created_by" uuid,
  CONSTRAINT "asset_images_pkey" PRIMARY KEY ("id")
);
CREATE TABLE public."asset_transfers" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "request_id" character varying,
  "current_location_id" uuid,
  "destination_location_id" uuid NOT NULL,
  "request_by" uuid,
  "request_date" date,
  "transfer_date" date,
  "transfer_doc_no" character varying,
  "transfer_completion_date" date,
  "status_id" uuid,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now(),
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  "asset_id" uuid,
  "notes" text,
  "asset_type" uuid,
  CONSTRAINT "asset_transfer_pkey" PRIMARY KEY ("id")
);
CREATE TABLE public."assets" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "code" character varying,
  "name" character varying NOT NULL,
  "type_id" uuid NOT NULL,
  "manufacturer_id" uuid NOT NULL,
  "category_id" uuid NOT NULL,
  "police_no" character varying,
  "capacity" double precision,
  "company_id" uuid NOT NULL,
  "license_no" character varying,
  "purchase_date" date,
  "purchase_cost" double precision,
  "serial_number" character varying,
  "supplier_id" uuid,
  "pool_id" uuid,
  "status_id" uuid,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now(),
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  "image" text,
  "group_id" uuid,
  "make_year" bigint,
  "model_id" uuid,
  "fms_police_number_1" text,
  "fms_model_number_1" text,
  "fms_weight_1" numeric,
  "fms_make_year_1" integer,
  "fms_capacity_1" numeric,
  "fms_size_1" text,
  "fms_voltage_1" numeric,
  "fms_output_1" numeric,
  "fms_axle_configuration_1" text,
  "fms_engine_1" text,
  "fms_transmission_1" text,
  "fms_power_1" text,
  "fms_torque_1" text,
  "fms_braking_system_1" text,
  "fms_cargo_box_1" text,
  "fms_overall_1" text,
  "fms_wheelbase_1" text,
  "fms_box_type_1" text,
  "dimension" character varying,
  "frame_number" character varying,
  "machine_number" character varying,
  "client_id" uuid,
  "is_rent" boolean DEFAULT false,
  "notes" text,
  CONSTRAINT "assets_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "assets_police_no_key" UNIQUE ("police_no")
);
CREATE TABLE public."attributtes" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "name" character varying NOT NULL,
  "status_id" uuid,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now(),
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  CONSTRAINT "attributte_pkey" PRIMARY KEY ("id")
);
CREATE TABLE public."batteries" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "asset_id" uuid NOT NULL,
  "serial_number" character varying NOT NULL,
  "no_battery" integer,
  "ah" integer,
  "manufacturer_id" uuid NOT NULL,
  "start_date" date NOT NULL,
  "km" bigint NOT NULL,
  "status_id" uuid,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now(),
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  CONSTRAINT "battery_pkey" PRIMARY KEY ("id")
);
CREATE TABLE public."bins" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "name" character varying NOT NULL,
  "rack_id" uuid NOT NULL,
  "level" bigint,
  "row" bigint,
  "column" bigint,
  "capacity_weight" numeric,
  "capacity_volume" numeric,
  "status_id" uuid,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now(),
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  CONSTRAINT "bins_pkey" PRIMARY KEY ("id")
);
CREATE TABLE public."categories" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "name" character varying NOT NULL,
  "status_id" uuid,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now(),
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  "group_id" uuid,
  CONSTRAINT "categories_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "categories_name_group_id_key" UNIQUE ("name", "group_id")
);
CREATE TABLE public."certificates" (
  "id" uuid,
  "no" character varying NOT NULL,
  "name" character varying NOT NULL,
  "category_id" uuid,
  "short_desc" character varying,
  "long_desc" character varying,
  "physical_location_id" uuid,
  "physical_location" character varying,
  "valid_start_date" date,
  "valid_end_date" date,
  "requistion_no" character varying,
  "purchase_order_no" character varying,
  "purchase_date" date,
  "purchase_cost" double precision,
  "image" text,
  "notes" text,
  "status_id" uuid,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now(),
  "modified_by" uuid,
  "modified" timestamp without time zone,
  CONSTRAINT "certificate_pkey" PRIMARY KEY ("id")
);
CREATE TABLE public."certificates_assets" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "certificate_id" uuid,
  "asset_id" uuid,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now(),
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  CONSTRAINT "certificates_assets_pkey" PRIMARY KEY ("id")
);
CREATE TABLE public."clients" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "code" character varying NOT NULL,
  "name" character varying NOT NULL,
  "address" character varying,
  "city" character varying,
  "state" character varying,
  "country" character varying,
  "phone" character varying,
  "fax" character varying,
  "email" character varying,
  "contact_person" character varying,
  "notes" text,
  "zip" character varying,
  "url" character varying,
  "image" text,
  "status_id" uuid,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now(),
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  "contact_number" character varying,
  CONSTRAINT "clients_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "clients_code_key" UNIQUE ("code"),
  CONSTRAINT "clients_name_key" UNIQUE ("name")
);
CREATE TABLE public."companies" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "name" character varying NOT NULL,
  "address" character varying,
  "city" character varying,
  "state" character varying,
  "country" character varying,
  "phone" character varying,
  "fax" character varying,
  "email" character varying,
  "contact" character varying,
  "zip" character varying,
  "url" character varying,
  "logo" text,
  "notes" text,
  "status_id" uuid,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now(),
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  "code" character varying NOT NULL,
  CONSTRAINT "company_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "companies_code_key" UNIQUE ("code"),
  CONSTRAINT "companies_name_key" UNIQUE ("name")
);
CREATE TABLE public."components" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "code" character varying,
  "name" character varying,
  "description" character varying,
  "manufacturer_id" uuid,
  "purchase_date" date,
  "purchase_cost" double precision,
  "quantity" bigint,
  "uom_id" uuid,
  "image" text,
  "part_number" character varying,
  "supplier_id" uuid,
  "order_number" character varying,
  "warranty_months" bigint,
  "status_id" uuid,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now(),
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  "company_id" uuid,
  "location_id" uuid,
  CONSTRAINT "component_pkey" PRIMARY KEY ("id")
);
CREATE TABLE public."consumables" (
  "id" uuid,
  "name" character varying NOT NULL,
  "location_id" uuid,
  "purchase_date" date,
  "purchase_cost" double precision,
  "quantity" bigint,
  "uom_id" uuid,
  "image" text,
  "manufacturer_id" uuid,
  "company_id" uuid,
  "supplier_id" uuid,
  "po_no" character varying,
  "status_id" uuid,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now(),
  "modified_by" uuid,
  "modified_date" character varying,
  CONSTRAINT "Consumables_pkey" PRIMARY KEY ("id")
);
CREATE TABLE public."cost_centers" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "code" character varying NOT NULL,
  "name" character varying NOT NULL,
  "status_id" uuid,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now(),
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  CONSTRAINT "cost_centers_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "cost_centers_code_key" UNIQUE ("code"),
  CONSTRAINT "cost_centers_name_key" UNIQUE ("name")
);
CREATE TABLE public."default_values" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "name" character varying NOT NULL,
  "value" text NOT NULL,
  "created_date" timestamp without time zone DEFAULT now() NOT NULL,
  "value2" character varying,
  "value3" character varying,
  "created_by" uuid,
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  CONSTRAINT "default_values_pkey" PRIMARY KEY ("id")
);
CREATE TABLE public."departments" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "company_id" uuid,
  "name" character varying NOT NULL,
  "manager_id" uuid NOT NULL,
  "status_id" uuid,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now(),
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  CONSTRAINT "departments_pkey" PRIMARY KEY ("id")
);
CREATE TABLE public."deprecated_periodic_maintenances_fees" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "periodic" bigint,
  "category_id" uuid,
  "item_id" uuid,
  "quantity" bigint,
  "price" double precision,
  "uom_id" uuid,
  "status_id" uuid,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now(),
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  CONSTRAINT "periodic_maintenances_fees_pkey" PRIMARY KEY ("id")
);
CREATE TABLE public."deprecated_reminders" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "name" character varying NOT NULL,
  "notes" text NOT NULL,
  "tag" text NOT NULL,
  "date" date NOT NULL,
  "time" time with time zone NOT NULL,
  "location" text NOT NULL,
  "early_reminder" integer NOT NULL,
  "uom_id" uuid NOT NULL,
  "repeat" character varying NOT NULL,
  "end_repeat" date NOT NULL,
  "priority" character varying NOT NULL,
  "url" text NOT NULL,
  "status_id" uuid NOT NULL,
  "created_by" uuid NOT NULL,
  "created_date" timestamp without time zone DEFAULT now() NOT NULL,
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  CONSTRAINT "reminders_pkey" PRIMARY KEY ("id")
);
CREATE TABLE public."deprecated_spk" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "company_id" uuid NOT NULL,
  "spk_number" character varying NOT NULL,
  "spk_date" timestamp without time zone NOT NULL,
  "manager_id" uuid NOT NULL,
  "mechanic_id" uuid NOT NULL,
  "pool_id" uuid NOT NULL,
  "job_details" text NOT NULL,
  "status_id" uuid,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now(),
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  CONSTRAINT "spk_pkey" PRIMARY KEY ("id")
);
CREATE TABLE public."deprecated_stocks" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "location_id" uuid,
  "item_id" uuid,
  "min_quantity" bigint DEFAULT 0,
  "current_quantity" bigint DEFAULT 0,
  "price" double precision DEFAULT 0,
  "uom_id" uuid,
  "rack_id" uuid,
  "status_id" uuid,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now(),
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  "notes" text,
  CONSTRAINT "stocks_pkey" PRIMARY KEY ("id")
);
CREATE TABLE public."deprecated_tires" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "armada_id" uuid NOT NULL,
  "position" character varying NOT NULL,
  "serial_number" character varying NOT NULL,
  "size" character varying NOT NULL,
  "manufacturer_id" uuid NOT NULL,
  "start_date" date NOT NULL,
  "km" bigint NOT NULL,
  "status_id" uuid,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now(),
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  CONSTRAINT "tire_pkey" PRIMARY KEY ("id")
);
CREATE TABLE public."deprecated_type_works" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "name" character varying NOT NULL,
  "status_id" uuid,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now(),
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  CONSTRAINT "type_work_pkey" PRIMARY KEY ("id")
);
CREATE TABLE public."document_types" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "name" character varying NOT NULL,
  "status_id" uuid,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now(),
  "modified_by" character varying,
  "modified_date" timestamp without time zone,
  CONSTRAINT "document_types_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "document_types_name_key" UNIQUE ("name")
);
CREATE TABLE public."email_alerts" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "name" character varying NOT NULL,
  "email_to" character varying NOT NULL,
  "email_cc" character varying,
  "cron_type" character varying NOT NULL,
  "cron_expression" character varying NOT NULL,
  "status_id" uuid,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now(),
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  CONSTRAINT "email_alerts_pkey" PRIMARY KEY ("id")
);
CREATE TABLE public."email_settings" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "code" character varying NOT NULL,
  "name" character varying NOT NULL,
  "to_emails" character varying NOT NULL,
  "cc_emails" character varying,
  "status_id" uuid,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now(),
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  CONSTRAINT "email_settings_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "email_settings_code_key" UNIQUE ("code")
);
CREATE TABLE public."employees" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "first_name" character varying NOT NULL,
  "last_name" character varying NOT NULL,
  "username" character varying NOT NULL,
  "job_id" uuid,
  "phone" character varying,
  "manager_id" uuid,
  "company_id" uuid,
  "country" character varying,
  "location_id" uuid,
  "employee_num" character varying,
  "avatar" character varying,
  "notes" character varying,
  "department_id" uuid,
  "address" character varying,
  "city" character varying,
  "state" character varying,
  "zip" character varying,
  "start_date" date,
  "end_date" date,
  "status_id" uuid,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now(),
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  "email" character varying,
  "account_num" character varying,
  "bank_name" character varying,
  CONSTRAINT "employees_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "employees_email_key" UNIQUE ("email"),
  CONSTRAINT "employees_first_name_last_name_key" UNIQUE ("first_name", "last_name")
);
CREATE TABLE public."extra_fields" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "name" character varying NOT NULL,
  "format" character varying,
  "element" character varying NOT NULL,
  "type" character varying NOT NULL,
  "values" text,
  "column_name" character varying,
  "show_in_list" boolean DEFAULT false,
  "status_id" uuid,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now() NOT NULL,
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  CONSTRAINT "extra_fields_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "extra_fields_name_key" UNIQUE ("name")
);
CREATE TABLE public."extra_fieldset_fields" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "extra_fieldset_id" uuid,
  "extra_field_id" uuid,
  "seq_no" bigint,
  "required" boolean,
  "status_id" uuid,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now(),
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  CONSTRAINT "extra_fieldset_fields_pkey" PRIMARY KEY ("id")
);
CREATE TABLE public."extra_fieldsets" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "name" character varying NOT NULL,
  "status_id" uuid,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now(),
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  CONSTRAINT "extra_fieldsets_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "extra_fieldsets_name_key" UNIQUE ("name")
);
CREATE TABLE public."groups" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "name" character varying NOT NULL,
  "status_id" uuid,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now(),
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  CONSTRAINT "group_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "groups_name_key" UNIQUE ("name")
);
CREATE TABLE public."inoils" (
  "id" uuid,
  "oil_id" uuid NOT NULL,
  "in_date" timestamp without time zone NOT NULL,
  "police_no" character varying NOT NULL,
  "driver_name" character varying NOT NULL,
  "sj_no" character varying,
  "po_no" character varying,
  "quantity" double precision DEFAULT 0 NOT NULL,
  "supplier_id" uuid NOT NULL,
  "status_id" uuid,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now() NOT NULL,
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  CONSTRAINT "inoils_pkey" PRIMARY KEY ("id")
);
CREATE TABLE public."inpart_details" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "inpart_id" uuid NOT NULL,
  "item_id" uuid NOT NULL,
  "quantity" numeric NOT NULL,
  "price" numeric NOT NULL,
  "uom_id" uuid NOT NULL,
  "notes" text,
  "status_id" uuid,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now() NOT NULL,
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  "quantity_used" numeric DEFAULT 0,
  "rack_id" uuid,
  "quantity_transfer" numeric DEFAULT '0'::numeric,
  CONSTRAINT "inpart_details_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "inpart_details_inpart_id_item_id_price_key" UNIQUE ("inpart_id", "item_id", "price")
);
CREATE TABLE public."inparts" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "company_id" uuid NOT NULL,
  "inpart_date" date NOT NULL,
  "po_number" character varying NOT NULL,
  "supplier_id" uuid NOT NULL,
  "notes" text,
  "status_id" uuid,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now() NOT NULL,
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  "pool_id" uuid,
  "po_id" uuid,
  "is_po" boolean DEFAULT true NOT NULL,
  "inpart_number" character varying,
  CONSTRAINT "inpart_pkey" PRIMARY KEY ("id")
);
CREATE TABLE public."item_categories" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "name" character varying NOT NULL,
  "status_id" uuid,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now(),
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  CONSTRAINT "item_categories_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "item_categories_name_key" UNIQUE ("name")
);
CREATE TABLE public."item_groups" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "name" character varying NOT NULL,
  "status_id" uuid,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now(),
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  CONSTRAINT "item_groups_pkey" PRIMARY KEY ("id")
);
CREATE TABLE public."item_transfer_details" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "item_transfer_id" uuid NOT NULL,
  "item_id" uuid,
  "quantity" bigint,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now(),
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  "rack_id" uuid,
  "destination_rack_id" uuid,
  CONSTRAINT "item_transfer_detail_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "item_transfer_details_item_transfer_id_item_id_key" UNIQUE ("item_transfer_id", "item_id")
);
CREATE TABLE public."item_transfer_sub_details" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "item_transfer_detail_id" uuid NOT NULL,
  "inpart_detail_id" uuid NOT NULL,
  "item_id" uuid NOT NULL,
  "quantity" numeric NOT NULL,
  "price" numeric NOT NULL,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now() NOT NULL,
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  CONSTRAINT "item_transfer_sub_details_pkey" PRIMARY KEY ("id")
);
CREATE TABLE public."item_transfers" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "request_id" character varying,
  "current_location_id" uuid NOT NULL,
  "destination_location_id" uuid NOT NULL,
  "request_by" uuid,
  "request_date" date,
  "transfer_date" date,
  "transfer_doc_no" character varying,
  "transfer_completion_date" date,
  "status_id" uuid,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now(),
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  "notes" text,
  "item_transfer_number" character varying,
  CONSTRAINT "item_transfer_pkey" PRIMARY KEY ("id")
);
CREATE TABLE public."items" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "code" character varying,
  "name" character varying,
  "description" text,
  "part_number" character varying,
  "manufacturer_id" uuid,
  "item_group_id" uuid,
  "notes" text,
  "status_id" uuid,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now(),
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  "uom_id" uuid,
  "item_category_id" uuid,
  CONSTRAINT "items_pkey" PRIMARY KEY ("id")
);
CREATE TABLE public."jobs" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "name" character varying NOT NULL,
  "status_id" uuid,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now(),
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  CONSTRAINT "jobs_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "jobs_name_key" UNIQUE ("name")
);
CREATE TABLE public."linsences" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "name" character varying NOT NULL,
  "serial" character varying,
  "purchase_date" date,
  "purchase_cost" double precision,
  "order_number" character varying,
  "seats" integer,
  "notes" text,
  "user_id" character varying,
  "depreciation_id" character varying,
  "license_name" character varying,
  "license_email" character varying,
  "depreciate" integer,
  "supplier_id" uuid,
  "expiration_date" date,
  "purchase_order" date,
  "termination_date" date,
  "maintained" boolean,
  "reassignable" boolean,
  "company_id" uuid,
  "manufacturer_id" uuid,
  "category_id" character varying,
  "status_id" uuid,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now(),
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  CONSTRAINT "lisence_pkey" PRIMARY KEY ("id")
);
CREATE TABLE public."maintenance_details" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "maintenance_id" uuid,
  "item_id" uuid,
  "quantity" numeric,
  "uom_id" uuid,
  "status_id" uuid,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now(),
  "modified_by" character varying,
  "modified_date" timestamp without time zone,
  "price" double precision DEFAULT 0,
  "is_internal_item" boolean DEFAULT false,
  "rack_id" uuid,
  "supplier_id" uuid,
  "notes" text,
  "reference_price" double precision DEFAULT 0,
  CONSTRAINT "maintenance_detail_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "maintenance_details_maintenance_id_item_id_key" UNIQUE ("maintenance_id", "item_id")
);
CREATE TABLE public."maintenance_fees" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "maintenance_id" uuid,
  "description" text,
  "amount" double precision,
  "status_id" uuid,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now(),
  "modified_by" character varying,
  "modified_date" timestamp without time zone,
  CONSTRAINT "maintenance_fees_pkey" PRIMARY KEY ("id")
);
CREATE TABLE public."maintenance_mechanics" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "maintenance_id" uuid,
  "mechanic_id" uuid,
  "status_id" uuid,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now(),
  "modified_by" character varying,
  "modified_date" timestamp without time zone,
  CONSTRAINT "maintenance_mechanics_pkey" PRIMARY KEY ("id")
);
CREATE TABLE public."maintenance_sub_details" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "maintenance_detail_id" uuid NOT NULL,
  "inpart_detail_id" uuid NOT NULL,
  "item_id" uuid NOT NULL,
  "quantity" numeric NOT NULL,
  "price" numeric NOT NULL,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now() NOT NULL,
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  CONSTRAINT "maintenance_sub_details_pkey" PRIMARY KEY ("id")
);
CREATE TABLE public."maintenance_type_works" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "maintenance_id" uuid,
  "type_work_id" uuid,
  "status_id" uuid,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now(),
  "modified_by" character varying,
  "modified_date" timestamp without time zone,
  CONSTRAINT "maintenance_type_works_pkey" PRIMARY KEY ("id")
);
CREATE TABLE public."maintenances" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "asset_id" uuid,
  "complains" text,
  "title" character varying,
  "in_date" timestamp without time zone,
  "start_date" timestamp without time zone,
  "estimate_date" timestamp without time zone,
  "actual_date" timestamp without time zone,
  "location_id" uuid,
  "is_warranty" boolean,
  "notes" text,
  "status_id" uuid,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now(),
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  "km_in" bigint DEFAULT 0,
  "km_maintenance" bigint DEFAULT 0,
  "return_date" timestamp without time zone,
  "return_by" uuid,
  "received_by" uuid,
  "requested_by" uuid,
  "fpa_code" character varying,
  "solution" text,
  "is_external_maintenance" boolean DEFAULT false,
  "supplier_id" uuid,
  "cost_center_id" uuid,
  "is_maintenance" boolean DEFAULT false NOT NULL,
  "vendor_id" uuid,
  "client_id" uuid,
  "pool_id" uuid,
  CONSTRAINT "maintenance_pkey" PRIMARY KEY ("id")
);
CREATE TABLE public."manufacturers" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "name" character varying NOT NULL,
  "image" text,
  "url" character varying,
  "phone" character varying,
  "email" character varying,
  "status_id" uuid,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now(),
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  CONSTRAINT "manufacturer_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "manufacturers_name_key" UNIQUE ("name")
);
CREATE TABLE public."models" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "name" character varying,
  "model_number" character varying,
  "manufacturer_id" uuid,
  "category_id" uuid,
  "image" text,
  "extra_fieldset_id" uuid,
  "notes" text,
  "type" character varying,
  "status_id" uuid,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now(),
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  CONSTRAINT "models_pkey" PRIMARY KEY ("id")
);
CREATE TABLE public."oils" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "name" character varying NOT NULL,
  "status_id" uuid,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now(),
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  CONSTRAINT "oils_pkey" PRIMARY KEY ("id")
);
CREATE TABLE public."outoils" (
  "id" uuid,
  "out_date" timestamp without time zone NOT NULL,
  "asset_id" uuid NOT NULL,
  "start_km" bigint DEFAULT 0,
  "end_km" bigint DEFAULT 0,
  "total_hours" bigint DEFAULT 0,
  "total_oils" bigint,
  "voucher_no" character varying,
  "recipient_by" uuid,
  "driver_id" uuid,
  "request_no" character varying,
  "request_by" character varying,
  "notes" text,
  "status_id" uuid,
  "created_by" uuid NOT NULL,
  "created_date" timestamp without time zone DEFAULT now() NOT NULL,
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  CONSTRAINT "outoils_pkey" PRIMARY KEY ("id")
);
CREATE TABLE public."outpart_details" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "outpart_id" uuid NOT NULL,
  "item_id" uuid NOT NULL,
  "quantity" numeric NOT NULL,
  "price" double precision DEFAULT '0'::double precision,
  "uom_id" uuid NOT NULL,
  "notes" text,
  "status_id" uuid,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now() NOT NULL,
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  "rack_id" uuid,
  CONSTRAINT "outpart_detail_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "outpart_details_outpart_id_item_id_key" UNIQUE ("outpart_id", "item_id")
);
CREATE TABLE public."outpart_sub_details" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "outpart_detail_id" uuid NOT NULL,
  "inpart_detail_id" uuid NOT NULL,
  "item_id" uuid NOT NULL,
  "quantity" numeric NOT NULL,
  "price" numeric NOT NULL,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now() NOT NULL,
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  CONSTRAINT "outpart_sub_details_pkey" PRIMARY KEY ("id")
);
CREATE TABLE public."outparts" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "company_id" uuid NOT NULL,
  "outpart_date" date DEFAULT now() NOT NULL,
  "fps_no" character varying NOT NULL,
  "fpa_no" character varying NOT NULL,
  "km_hm_no" bigint NOT NULL,
  "asset_id" uuid,
  "notes" text,
  "status_id" uuid,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now() NOT NULL,
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  "pool_id" uuid NOT NULL,
  CONSTRAINT "outpart_pkey" PRIMARY KEY ("id")
);
CREATE TABLE public."page_permissions" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "permission_id" uuid NOT NULL,
  "page_id" uuid NOT NULL,
  "status_id" uuid,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now(),
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  CONSTRAINT "page_permissions_pkey" PRIMARY KEY ("id")
);
CREATE TABLE public."pages" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "name" character varying NOT NULL,
  "status_id" uuid,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now(),
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  "order_by" integer,
  CONSTRAINT "pages_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "pages_name_key" UNIQUE ("name")
);
CREATE TABLE public."permissions" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "name" character varying NOT NULL,
  "status_id" uuid,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now(),
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  "order_by" integer,
  CONSTRAINT "permissions_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "permissions_name_key" UNIQUE ("name")
);
CREATE TABLE public."po" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "company_id" uuid,
  "supplier_id" uuid NOT NULL,
  "po_number" character varying NOT NULL,
  "po_date" timestamp without time zone NOT NULL,
  "total_amount" numeric DEFAULT '0'::numeric,
  "status_id" uuid,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now(),
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  "disc" numeric DEFAULT '0'::numeric,
  "is_ppn" boolean DEFAULT false NOT NULL,
  "ppn_value" numeric DEFAULT '0'::numeric,
  "disc_type" integer DEFAULT 0,
  "notes" text,
  "sub_total" numeric DEFAULT '0'::numeric,
  "ppn_total" numeric DEFAULT '0'::numeric,
  "due_date" integer,
  "payment_type" character varying,
  CONSTRAINT "po_pkey" PRIMARY KEY ("id")
);
CREATE TABLE public."po_details" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "po_id" uuid,
  "item_id" uuid NOT NULL,
  "quantity" integer NOT NULL,
  "price" double precision,
  "uom_id" uuid,
  "status_id" uuid,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now(),
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  "disc" numeric DEFAULT '0'::numeric,
  CONSTRAINT "po_details_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "po_details_po_id_item_id_key" UNIQUE ("po_id", "item_id")
);
CREATE TABLE public."pool_clients" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "pool_id" uuid NOT NULL,
  "client_id" uuid NOT NULL,
  "status_id" uuid,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now(),
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  CONSTRAINT "pool_clients_pkey" PRIMARY KEY ("id")
);
CREATE TABLE public."pools" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "name" character varying NOT NULL,
  "address" character varying,
  "city" character varying,
  "state" character varying,
  "country" character varying,
  "phone" character varying,
  "fax" character varying,
  "email" character varying,
  "contact" character varying,
  "zip" character varying,
  "url" character varying,
  "logo" text,
  "status_id" uuid DEFAULT '28e75fa2-ca6f-4ea7-827d-5251133bf8d2'::uuid,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now(),
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  "region_id" uuid,
  "company_id" uuid,
  CONSTRAINT "pool_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "pools_name_key" UNIQUE ("name")
);
CREATE TABLE public."racks" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "pool_id" uuid NOT NULL,
  "name" character varying NOT NULL,
  "zone" character varying NOT NULL,
  "row" bigint,
  "column" bigint,
  "level" bigint,
  "capacity_weight" numeric,
  "capacity_volume" numeric,
  "status_id" uuid,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now(),
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  CONSTRAINT "racks_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "racks_pool_id_name_key" UNIQUE ("pool_id", "name")
);
CREATE TABLE public."regions" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "code" character varying NOT NULL,
  "name" character varying NOT NULL,
  "status_id" uuid,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now(),
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  CONSTRAINT "regions_pkey" PRIMARY KEY ("id")
);
CREATE TABLE public."reports" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "template_id" character varying NOT NULL,
  "name" character varying NOT NULL,
  "status_id" uuid NOT NULL,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now(),
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  CONSTRAINT "reports_pkey" PRIMARY KEY ("id")
);
CREATE TABLE public."role_page_permissions" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "role_id" uuid NOT NULL,
  "page_permission_id" uuid NOT NULL,
  "status_id" uuid,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now(),
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  "is_access" boolean DEFAULT false,
  CONSTRAINT "role_permissions_pkey" PRIMARY KEY ("id")
);
CREATE TABLE public."roles" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "name" character varying NOT NULL,
  "status_id" uuid,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now(),
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  CONSTRAINT "roles_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "roles_name_key" UNIQUE ("name")
);
CREATE TABLE public."sequence_reset_log" (
  "id" integer DEFAULT 1,
  "last_reset_year" integer NOT NULL,
  CONSTRAINT "sequence_reset_log_pkey" PRIMARY KEY ("id")
);
CREATE TABLE public."spare_parts" (
  "no" serial,
  "lokasi" character varying(255),
  "rack_no" character varying(255),
  "part_no" character varying(255),
  "nama_sparepart" character varying(255),
  "manufaktur" character varying(255),
  "nama_system" character varying(255),
  "kategori" character varying(255),
  "so" integer,
  "uom" character varying(255),
  "harga" integer,
  CONSTRAINT "spare_parts_pkey" PRIMARY KEY ("no")
);
CREATE TABLE public."status" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "name" character varying NOT NULL,
  "color" character varying,
  "notes" text,
  "archived" boolean,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now(),
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  CONSTRAINT "status_pkey" PRIMARY KEY ("id")
);
CREATE TABLE public."stock_allocation_log" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "inpart_detail_id" uuid NOT NULL,
  "item_id" uuid NOT NULL,
  "quantity_used" numeric NOT NULL,
  "price" numeric NOT NULL,
  "allocation_date" timestamp without time zone DEFAULT now() NOT NULL,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now() NOT NULL,
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  CONSTRAINT "stock_allocation_log_pkey" PRIMARY KEY ("id")
);
CREATE TABLE public."stock_opname" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "location_id" uuid NOT NULL,
  "opname_by" uuid NOT NULL,
  "opname_date" timestamp without time zone,
  "notes" text,
  "status_id" uuid,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now(),
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  CONSTRAINT "stock_opname_pkey" PRIMARY KEY ("id")
);
CREATE TABLE public."stock_opname_details" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "stock_opname_id" uuid,
  "item_id" uuid,
  "rack_id" uuid,
  "quantity" bigint DEFAULT 0,
  "uom_id" uuid,
  "notes" text,
  "status_id" uuid,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now(),
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  CONSTRAINT "stock_opname_details_pkey" PRIMARY KEY ("id")
);
CREATE TABLE public."suppliers" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "name" character varying NOT NULL,
  "address" character varying,
  "city" character varying,
  "state" character varying,
  "country" character varying,
  "phone" character varying,
  "fax" character varying,
  "email" character varying,
  "contact_person" character varying,
  "notes" text,
  "zip" character varying,
  "url" character varying,
  "image" text,
  "status_id" uuid,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now(),
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  "contact_mobile" character varying,
  "pool_id" uuid,
  "bank_name" character varying,
  "bank_account_name" character varying,
  "bank_account_no" character varying,
  "bank_branch_address" character varying,
  CONSTRAINT "supplier_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "suppliers_name_key" UNIQUE ("name")
);
CREATE TABLE public."transaction_logs" (
  "id" character varying(36),
  "transaction_id" character varying(36) NOT NULL,
  "table" character varying(100) NOT NULL,
  "action" character varying(15) NOT NULL,
  "old_values" text NOT NULL,
  "new_values" text NOT NULL,
  "changed_by" text,
  "changed_date" timestamp without time zone DEFAULT now(),
  CONSTRAINT "pk_transaction_logs" PRIMARY KEY ("id")
);
CREATE TABLE public."types" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "name" character varying NOT NULL,
  "status_id" uuid,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now(),
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  "category_id" uuid,
  CONSTRAINT "type_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "types_name_category_id_key" UNIQUE ("name", "category_id")
);
CREATE TABLE public."uoms" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "code" character varying NOT NULL,
  "name" character varying NOT NULL,
  "status_id" uuid,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now(),
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  CONSTRAINT "uom_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "uoms_code_key" UNIQUE ("code"),
  CONSTRAINT "uoms_name_key" UNIQUE ("name")
);
CREATE TABLE public."user_roles" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "user_id" uuid NOT NULL,
  "role_id" uuid NOT NULL,
  "status_id" uuid,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now(),
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  CONSTRAINT "user_roles_pkey" PRIMARY KEY ("id")
);
CREATE TABLE public."users" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "first_name" character varying NOT NULL,
  "last_name" character varying NOT NULL,
  "username" character varying NOT NULL,
  "job_id" uuid,
  "phone" character varying,
  "password" character varying,
  "manager_id" uuid,
  "last_login" timestamp without time zone,
  "company_id" uuid,
  "country" character varying,
  "location_id" uuid,
  "employee_num" character varying,
  "avatar" character varying,
  "notes" character varying,
  "department_id" uuid,
  "address" character varying,
  "city" character varying,
  "state" character varying,
  "zip" character varying,
  "start_date" date,
  "end_date" date,
  "status_id" uuid,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now(),
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  "email" character varying,
  CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);
CREATE TABLE public."vendors" (
  "id" uuid DEFAULT uuid_generate_v4(),
  "name" character varying NOT NULL,
  "address" character varying,
  "city" character varying,
  "state" character varying,
  "country" character varying,
  "phone" character varying,
  "fax" character varying,
  "email" character varying,
  "contact_person" character varying,
  "notes" text,
  "zip" character varying,
  "url" character varying,
  "image" text,
  "map_x" double precision,
  "map_y" double precision,
  "status_id" uuid,
  "created_by" uuid,
  "created_date" timestamp without time zone DEFAULT now() NOT NULL,
  "modified_by" uuid,
  "modified_date" timestamp without time zone,
  "contact_mobile" character varying,
  CONSTRAINT "vendor_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "vendors_name_key" UNIQUE ("name")
);
ALTER TABLE public."asset_attributes" ADD CONSTRAINT "asset_attribute_attribute_id_fkey" FOREIGN KEY ("attribute_id") REFERENCES public.attributtes(id);
ALTER TABLE public."asset_attributes" ADD CONSTRAINT "asset_attribute_component_id_fkey" FOREIGN KEY ("asset_id") REFERENCES public.assets(id);
ALTER TABLE public."asset_documents" ADD CONSTRAINT "asset_documents_asset_id_fkey" FOREIGN KEY ("asset_id") REFERENCES public.assets(id);
ALTER TABLE public."asset_documents" ADD CONSTRAINT "asset_documents_document_type_id_fkey" FOREIGN KEY ("document_type_id") REFERENCES public.document_types(id);
ALTER TABLE public."asset_images" ADD CONSTRAINT "asset_images_asset_id_fkey" FOREIGN KEY ("asset_id") REFERENCES public.assets(id);
ALTER TABLE public."asset_transfers" ADD CONSTRAINT "asset_transfer_current_location_id_fkey" FOREIGN KEY ("current_location_id") REFERENCES public.pools(id);
ALTER TABLE public."asset_transfers" ADD CONSTRAINT "asset_transfer_destination_location_id_fkey" FOREIGN KEY ("destination_location_id") REFERENCES public.pools(id);
ALTER TABLE public."asset_transfers" ADD CONSTRAINT "asset_transfer_request_by_fkey" FOREIGN KEY ("request_by") REFERENCES public.users(id);
ALTER TABLE public."asset_transfers" ADD CONSTRAINT "asset_transfers_asset_id_fkey" FOREIGN KEY ("asset_id") REFERENCES public.assets(id);
ALTER TABLE public."asset_transfers" ADD CONSTRAINT "asset_transfers_asset_type_fkey" FOREIGN KEY ("asset_type") REFERENCES public.types(id);
ALTER TABLE public."asset_transfers" ADD CONSTRAINT "asset_transfers_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES public.status(id);
ALTER TABLE public."assets" ADD CONSTRAINT "assets_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES public.categories(id);
ALTER TABLE public."assets" ADD CONSTRAINT "assets_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES public.clients(id);
ALTER TABLE public."assets" ADD CONSTRAINT "assets_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES public.companies(id);
ALTER TABLE public."assets" ADD CONSTRAINT "assets_group_id_fkey" FOREIGN KEY ("group_id") REFERENCES public.groups(id);
ALTER TABLE public."assets" ADD CONSTRAINT "assets_manufacturer_id_fkey" FOREIGN KEY ("manufacturer_id") REFERENCES public.manufacturers(id);
ALTER TABLE public."assets" ADD CONSTRAINT "assets_model_id_fkey" FOREIGN KEY ("model_id") REFERENCES public.models(id);
ALTER TABLE public."assets" ADD CONSTRAINT "assets_modified_by_fkey" FOREIGN KEY ("modified_by") REFERENCES public.users(id);
ALTER TABLE public."assets" ADD CONSTRAINT "assets_pool_id_fkey" FOREIGN KEY ("pool_id") REFERENCES public.pools(id);
ALTER TABLE public."assets" ADD CONSTRAINT "assets_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES public.status(id);
ALTER TABLE public."assets" ADD CONSTRAINT "assets_supplier_id_fkey" FOREIGN KEY ("supplier_id") REFERENCES public.suppliers(id);
ALTER TABLE public."assets" ADD CONSTRAINT "assets_type_id_fkey" FOREIGN KEY ("type_id") REFERENCES public.types(id);
ALTER TABLE public."attributtes" ADD CONSTRAINT "attribute_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES public.status(id);
ALTER TABLE public."batteries" ADD CONSTRAINT "battery_asset_id_fkey" FOREIGN KEY ("asset_id") REFERENCES public.assets(id);
ALTER TABLE public."batteries" ADD CONSTRAINT "battery_manufacturer_id_fkey" FOREIGN KEY ("manufacturer_id") REFERENCES public.manufacturers(id);
ALTER TABLE public."batteries" ADD CONSTRAINT "battery_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES public.status(id);
ALTER TABLE public."bins" ADD CONSTRAINT "bins_rack_id_fkey" FOREIGN KEY ("rack_id") REFERENCES public.racks(id);
ALTER TABLE public."categories" ADD CONSTRAINT "categories_group_id_fkey" FOREIGN KEY ("group_id") REFERENCES public.groups(id);
ALTER TABLE public."categories" ADD CONSTRAINT "categories_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES public.status(id);
ALTER TABLE public."certificates_assets" ADD CONSTRAINT "certificates_assets_asset_id_fkey" FOREIGN KEY ("asset_id") REFERENCES public.assets(id);
ALTER TABLE public."certificates_assets" ADD CONSTRAINT "certificates_assets_certificate_id_fkey" FOREIGN KEY ("certificate_id") REFERENCES public.certificates(id);
ALTER TABLE public."clients" ADD CONSTRAINT "clients_status_fkey" FOREIGN KEY ("status_id") REFERENCES public.status(id);
ALTER TABLE public."companies" ADD CONSTRAINT "company_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES public.status(id);
ALTER TABLE public."components" ADD CONSTRAINT "component_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES public.companies(id);
ALTER TABLE public."components" ADD CONSTRAINT "component_location_id" FOREIGN KEY ("location_id") REFERENCES public.pools(id);
ALTER TABLE public."components" ADD CONSTRAINT "component_manufacturer_id_fkey" FOREIGN KEY ("manufacturer_id") REFERENCES public.manufacturers(id);
ALTER TABLE public."components" ADD CONSTRAINT "component_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES public.status(id);
ALTER TABLE public."components" ADD CONSTRAINT "component_supplier_id_fkey" FOREIGN KEY ("supplier_id") REFERENCES public.suppliers(id);
ALTER TABLE public."components" ADD CONSTRAINT "component_uom_id_fkey" FOREIGN KEY ("uom_id") REFERENCES public.uoms(id);
ALTER TABLE public."deprecated_periodic_maintenances_fees" ADD CONSTRAINT "periodic_maintenances_fees_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES public.categories(id);
ALTER TABLE public."deprecated_periodic_maintenances_fees" ADD CONSTRAINT "periodic_maintenances_fees_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES public.items(id);
ALTER TABLE public."deprecated_periodic_maintenances_fees" ADD CONSTRAINT "periodic_maintenances_fees_uom_id_fkey" FOREIGN KEY ("uom_id") REFERENCES public.uoms(id);
ALTER TABLE public."deprecated_stocks" ADD CONSTRAINT "stocks_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES public.items(id);
ALTER TABLE public."deprecated_stocks" ADD CONSTRAINT "stocks_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES public.pools(id);
ALTER TABLE public."deprecated_stocks" ADD CONSTRAINT "stocks_uom_id_fkey" FOREIGN KEY ("uom_id") REFERENCES public.uoms(id);
ALTER TABLE public."deprecated_tires" ADD CONSTRAINT "tire_armada_id_fkey" FOREIGN KEY ("armada_id") REFERENCES public.assets(id);
ALTER TABLE public."deprecated_tires" ADD CONSTRAINT "tire_manufacture_id_fkey" FOREIGN KEY ("manufacturer_id") REFERENCES public.manufacturers(id);
ALTER TABLE public."deprecated_tires" ADD CONSTRAINT "tire_status_id" FOREIGN KEY ("status_id") REFERENCES public.status(id);
ALTER TABLE public."employees" ADD CONSTRAINT "employees_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES public.companies(id);
ALTER TABLE public."employees" ADD CONSTRAINT "employees_department_id_fkey" FOREIGN KEY ("department_id") REFERENCES public.departments(id);
ALTER TABLE public."employees" ADD CONSTRAINT "employees_job_id" FOREIGN KEY ("job_id") REFERENCES public.jobs(id);
ALTER TABLE public."employees" ADD CONSTRAINT "employees_location_id" FOREIGN KEY ("location_id") REFERENCES public.pools(id);
ALTER TABLE public."extra_fieldset_fields" ADD CONSTRAINT "extra_fieldset_fields_extra_field_id_fkey" FOREIGN KEY ("extra_field_id") REFERENCES public.extra_fields(id);
ALTER TABLE public."extra_fieldset_fields" ADD CONSTRAINT "extra_fieldset_fields_extra_fieldset_id_fkey" FOREIGN KEY ("extra_fieldset_id") REFERENCES public.extra_fieldsets(id);
ALTER TABLE public."inoils" ADD CONSTRAINT "inoils_oil_id_fkey" FOREIGN KEY ("oil_id") REFERENCES public.oils(id);
ALTER TABLE public."inoils" ADD CONSTRAINT "inoils_supplier_id_fkey" FOREIGN KEY ("supplier_id") REFERENCES public.suppliers(id);
ALTER TABLE public."inpart_details" ADD CONSTRAINT "inpart_details_inpart_id_fkey" FOREIGN KEY ("inpart_id") REFERENCES public.inparts(id);
ALTER TABLE public."inpart_details" ADD CONSTRAINT "inpart_details_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES public.items(id);
ALTER TABLE public."inpart_details" ADD CONSTRAINT "inpart_details_rack_id_fkey" FOREIGN KEY ("rack_id") REFERENCES public.racks(id);
ALTER TABLE public."inpart_details" ADD CONSTRAINT "inpart_details_uom_id_fkey" FOREIGN KEY ("uom_id") REFERENCES public.uoms(id);
ALTER TABLE public."inparts" ADD CONSTRAINT "inpart_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES public.companies(id);
ALTER TABLE public."inparts" ADD CONSTRAINT "inpart_supplier_id_fkey" FOREIGN KEY ("supplier_id") REFERENCES public.suppliers(id);
ALTER TABLE public."inparts" ADD CONSTRAINT "inparts_modified_by_fkey" FOREIGN KEY ("modified_by") REFERENCES public.users(id);
ALTER TABLE public."inparts" ADD CONSTRAINT "inparts_po_id_fkey" FOREIGN KEY ("po_id") REFERENCES public.po(id);
ALTER TABLE public."inparts" ADD CONSTRAINT "inparts_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES public.status(id);
ALTER TABLE public."item_transfer_details" ADD CONSTRAINT "item_transfer_detail_item_id" FOREIGN KEY ("item_id") REFERENCES public.items(id);
ALTER TABLE public."item_transfer_details" ADD CONSTRAINT "item_transfer_details_destination_rack_id_fkey" FOREIGN KEY ("destination_rack_id") REFERENCES public.racks(id);
ALTER TABLE public."item_transfer_details" ADD CONSTRAINT "item_transfer_details_rack_id_fkey" FOREIGN KEY ("rack_id") REFERENCES public.racks(id);
ALTER TABLE public."item_transfer_details" ADD CONSTRAINT "item_transfers_detail_item_transfer_id" FOREIGN KEY ("item_transfer_id") REFERENCES public.item_transfers(id);
ALTER TABLE public."item_transfer_sub_details" ADD CONSTRAINT "item_transfer_sub_details_inpart_detail_id_fkey" FOREIGN KEY ("inpart_detail_id") REFERENCES public.inpart_details(id);
ALTER TABLE public."item_transfer_sub_details" ADD CONSTRAINT "item_transfer_sub_details_item_transfer_detail_id_fkey" FOREIGN KEY ("item_transfer_detail_id") REFERENCES public.item_transfer_details(id);
ALTER TABLE public."item_transfers" ADD CONSTRAINT "item_transfer_current_location_id_fkey" FOREIGN KEY ("current_location_id") REFERENCES public.pools(id);
ALTER TABLE public."item_transfers" ADD CONSTRAINT "item_transfer_destination_location_id_fkey" FOREIGN KEY ("destination_location_id") REFERENCES public.pools(id);
ALTER TABLE public."item_transfers" ADD CONSTRAINT "item_transfer_request_by_fkey" FOREIGN KEY ("request_by") REFERENCES public.users(id);
ALTER TABLE public."item_transfers" ADD CONSTRAINT "item_transfers_modified_by_fkey" FOREIGN KEY ("modified_by") REFERENCES public.users(id);
ALTER TABLE public."item_transfers" ADD CONSTRAINT "item_transfers_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES public.status(id);
ALTER TABLE public."items" ADD CONSTRAINT "items_item_category_id_fkey" FOREIGN KEY ("item_category_id") REFERENCES public.item_categories(id);
ALTER TABLE public."items" ADD CONSTRAINT "items_item_group_id_fkey" FOREIGN KEY ("item_group_id") REFERENCES public.item_groups(id);
ALTER TABLE public."items" ADD CONSTRAINT "items_manufacturer_id_fkey" FOREIGN KEY ("manufacturer_id") REFERENCES public.manufacturers(id);
ALTER TABLE public."items" ADD CONSTRAINT "items_modified_by_fkey" FOREIGN KEY ("modified_by") REFERENCES public.users(id);
ALTER TABLE public."items" ADD CONSTRAINT "items_uom_id_fkey" FOREIGN KEY ("uom_id") REFERENCES public.uoms(id);
ALTER TABLE public."maintenance_details" ADD CONSTRAINT "maintenance_detail_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES public.items(id);
ALTER TABLE public."maintenance_details" ADD CONSTRAINT "maintenance_detail_maintenance_id_fkey" FOREIGN KEY ("maintenance_id") REFERENCES public.maintenances(id);
ALTER TABLE public."maintenance_details" ADD CONSTRAINT "maintenance_detail_uom_id_fkey" FOREIGN KEY ("uom_id") REFERENCES public.uoms(id);
ALTER TABLE public."maintenance_details" ADD CONSTRAINT "maintenance_details_rack_id_fkey" FOREIGN KEY ("rack_id") REFERENCES public.racks(id);
ALTER TABLE public."maintenance_details" ADD CONSTRAINT "maintenance_details_supplier_id_fkey" FOREIGN KEY ("supplier_id") REFERENCES public.suppliers(id);
ALTER TABLE public."maintenance_fees" ADD CONSTRAINT "maintenance_fees_maintenance_id_fkey" FOREIGN KEY ("maintenance_id") REFERENCES public.maintenances(id);
ALTER TABLE public."maintenance_mechanics" ADD CONSTRAINT "maintenance_mechanics_maintenance_id_fkey" FOREIGN KEY ("maintenance_id") REFERENCES public.maintenances(id);
ALTER TABLE public."maintenance_mechanics" ADD CONSTRAINT "maintenance_mechanics_mechanic_id_fkey" FOREIGN KEY ("mechanic_id") REFERENCES public.employees(id);
ALTER TABLE public."maintenance_sub_details" ADD CONSTRAINT "maintenance_sub_details_inpart_detail_id_fkey" FOREIGN KEY ("inpart_detail_id") REFERENCES public.inpart_details(id);
ALTER TABLE public."maintenance_sub_details" ADD CONSTRAINT "maintenance_sub_details_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES public.items(id);
ALTER TABLE public."maintenance_sub_details" ADD CONSTRAINT "maintenance_sub_details_maintenance_detail_id_fkey" FOREIGN KEY ("maintenance_detail_id") REFERENCES public.maintenance_details(id);
ALTER TABLE public."maintenance_type_works" ADD CONSTRAINT "maintenance_type_works_maintenance_id_fkey" FOREIGN KEY ("maintenance_id") REFERENCES public.maintenances(id);
ALTER TABLE public."maintenance_type_works" ADD CONSTRAINT "maintenance_type_works_type_work_id_fkey" FOREIGN KEY ("type_work_id") REFERENCES public.deprecated_type_works(id);
ALTER TABLE public."maintenances" ADD CONSTRAINT "maintenance_asset_id_fkey" FOREIGN KEY ("asset_id") REFERENCES public.assets(id);
ALTER TABLE public."maintenances" ADD CONSTRAINT "maintenance_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES public.pools(id);
ALTER TABLE public."maintenances" ADD CONSTRAINT "maintenance_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES public.status(id);
ALTER TABLE public."maintenances" ADD CONSTRAINT "maintenances_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES public.clients(id);
ALTER TABLE public."maintenances" ADD CONSTRAINT "maintenances_cost_center_id_fkey" FOREIGN KEY ("cost_center_id") REFERENCES public.cost_centers(id);
ALTER TABLE public."maintenances" ADD CONSTRAINT "maintenances_modified_by_fkey" FOREIGN KEY ("modified_by") REFERENCES public.users(id);
ALTER TABLE public."maintenances" ADD CONSTRAINT "maintenances_pool_id_fkey" FOREIGN KEY ("pool_id") REFERENCES public.pools(id);
ALTER TABLE public."maintenances" ADD CONSTRAINT "maintenances_received_by_fkey" FOREIGN KEY ("received_by") REFERENCES public.employees(id);
ALTER TABLE public."maintenances" ADD CONSTRAINT "maintenances_requested_by_fkey" FOREIGN KEY ("requested_by") REFERENCES public.employees(id);
ALTER TABLE public."maintenances" ADD CONSTRAINT "maintenances_return_by_fkey" FOREIGN KEY ("return_by") REFERENCES public.employees(id);
ALTER TABLE public."maintenances" ADD CONSTRAINT "maintenances_supplier_id_fkey" FOREIGN KEY ("supplier_id") REFERENCES public.suppliers(id);
ALTER TABLE public."maintenances" ADD CONSTRAINT "maintenances_vendor_id_fkey" FOREIGN KEY ("vendor_id") REFERENCES public.vendors(id);
ALTER TABLE public."manufacturers" ADD CONSTRAINT "manufacturer_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES public.status(id);
ALTER TABLE public."models" ADD CONSTRAINT "models_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES public.categories(id);
ALTER TABLE public."models" ADD CONSTRAINT "models_extra_fieldset_id_fkey" FOREIGN KEY ("extra_fieldset_id") REFERENCES public.extra_fieldsets(id);
ALTER TABLE public."outoils" ADD CONSTRAINT "outoils_asset_id_fkey" FOREIGN KEY ("asset_id") REFERENCES public.assets(id);
ALTER TABLE public."outpart_details" ADD CONSTRAINT "outpart_details_oum_id_fkey" FOREIGN KEY ("uom_id") REFERENCES public.uoms(id);
ALTER TABLE public."outpart_details" ADD CONSTRAINT "outpart_details_outpart_id_fkey" FOREIGN KEY ("outpart_id") REFERENCES public.outparts(id);
ALTER TABLE public."outpart_details" ADD CONSTRAINT "outpart_details_rack_id_fkey" FOREIGN KEY ("rack_id") REFERENCES public.racks(id);
ALTER TABLE public."outpart_details" ADD CONSTRAINT "outparts_details_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES public.items(id);
ALTER TABLE public."outpart_sub_details" ADD CONSTRAINT "outpart_sub_details_inpart_detail_id_fkey" FOREIGN KEY ("inpart_detail_id") REFERENCES public.inpart_details(id);
ALTER TABLE public."outpart_sub_details" ADD CONSTRAINT "outpart_sub_details_outpart_detail_id_fkey" FOREIGN KEY ("outpart_detail_id") REFERENCES public.outpart_details(id);
ALTER TABLE public."outparts" ADD CONSTRAINT "outparts_asset_id_fkey" FOREIGN KEY ("asset_id") REFERENCES public.assets(id);
ALTER TABLE public."outparts" ADD CONSTRAINT "outparts_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES public.companies(id);
ALTER TABLE public."outparts" ADD CONSTRAINT "outparts_modified_by_fkey" FOREIGN KEY ("modified_by") REFERENCES public.users(id);
ALTER TABLE public."outparts" ADD CONSTRAINT "outparts_pool_id_fkey" FOREIGN KEY ("pool_id") REFERENCES public.pools(id);
ALTER TABLE public."outparts" ADD CONSTRAINT "outparts_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES public.status(id);
ALTER TABLE public."page_permissions" ADD CONSTRAINT "page_permissions_page_id_fkey" FOREIGN KEY ("page_id") REFERENCES public.pages(id);
ALTER TABLE public."page_permissions" ADD CONSTRAINT "page_permissions_permission_id_fkey" FOREIGN KEY ("permission_id") REFERENCES public.permissions(id);
ALTER TABLE public."po" ADD CONSTRAINT "po_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES public.companies(id);
ALTER TABLE public."po" ADD CONSTRAINT "po_modified_by_fkey" FOREIGN KEY ("modified_by") REFERENCES public.users(id);
ALTER TABLE public."po" ADD CONSTRAINT "po_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES public.status(id);
ALTER TABLE public."po" ADD CONSTRAINT "po_supplier_id_fkey" FOREIGN KEY ("supplier_id") REFERENCES public.suppliers(id);
ALTER TABLE public."po_details" ADD CONSTRAINT "po_details_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES public.items(id);
ALTER TABLE public."po_details" ADD CONSTRAINT "po_details_po_id_fkey" FOREIGN KEY ("po_id") REFERENCES public.po(id);
ALTER TABLE public."po_details" ADD CONSTRAINT "po_details_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES public.status(id);
ALTER TABLE public."po_details" ADD CONSTRAINT "po_details_uom_id_fkey" FOREIGN KEY ("uom_id") REFERENCES public.uoms(id);
ALTER TABLE public."pool_clients" ADD CONSTRAINT "pool_clients_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES public.clients(id);
ALTER TABLE public."pool_clients" ADD CONSTRAINT "pool_clients_pool_id_fkey" FOREIGN KEY ("pool_id") REFERENCES public.pools(id);
ALTER TABLE public."pools" ADD CONSTRAINT "pool_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES public.status(id);
ALTER TABLE public."pools" ADD CONSTRAINT "pools_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES public.companies(id);
ALTER TABLE public."pools" ADD CONSTRAINT "pools_modified_by_fkey" FOREIGN KEY ("modified_by") REFERENCES public.users(id);
ALTER TABLE public."pools" ADD CONSTRAINT "pools_region_id_fkey" FOREIGN KEY ("region_id") REFERENCES public.regions(id);
ALTER TABLE public."racks" ADD CONSTRAINT "racks_pool_id_fkey" FOREIGN KEY ("pool_id") REFERENCES public.pools(id);
ALTER TABLE public."reports" ADD CONSTRAINT "reports_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES public.status(id);
ALTER TABLE public."role_page_permissions" ADD CONSTRAINT "role_page_permissions_page_permission_id_fkey" FOREIGN KEY ("page_permission_id") REFERENCES public.page_permissions(id);
ALTER TABLE public."role_page_permissions" ADD CONSTRAINT "role_page_permissions_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES public.roles(id);
ALTER TABLE public."stock_opname" ADD CONSTRAINT "stock_opname_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES public.pools(id);
ALTER TABLE public."stock_opname" ADD CONSTRAINT "stock_opname_modified_by_fkey" FOREIGN KEY ("modified_by") REFERENCES public.users(id);
ALTER TABLE public."stock_opname" ADD CONSTRAINT "stock_opname_opname_by_fkey" FOREIGN KEY ("opname_by") REFERENCES public.users(id);
ALTER TABLE public."stock_opname_details" ADD CONSTRAINT "stock_opname_details_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES public.items(id);
ALTER TABLE public."stock_opname_details" ADD CONSTRAINT "stock_opname_details_stock_opname_id_fkey" FOREIGN KEY ("stock_opname_id") REFERENCES public.stock_opname(id);
ALTER TABLE public."stock_opname_details" ADD CONSTRAINT "stock_opname_details_uom_id_fkey" FOREIGN KEY ("uom_id") REFERENCES public.uoms(id);
ALTER TABLE public."suppliers" ADD CONSTRAINT "supplier_status_fkey" FOREIGN KEY ("status_id") REFERENCES public.status(id);
ALTER TABLE public."suppliers" ADD CONSTRAINT "suppliers_pool_id_fkey" FOREIGN KEY ("pool_id") REFERENCES public.pools(id);
ALTER TABLE public."types" ADD CONSTRAINT "types_category_id" FOREIGN KEY ("category_id") REFERENCES public.categories(id);
ALTER TABLE public."user_roles" ADD CONSTRAINT "user_roles_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES public.roles(id);
ALTER TABLE public."user_roles" ADD CONSTRAINT "user_roles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES public.users(id);
ALTER TABLE public."users" ADD CONSTRAINT "users_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES public.companies(id);
ALTER TABLE public."users" ADD CONSTRAINT "users_department_id_fkey" FOREIGN KEY ("department_id") REFERENCES public.departments(id);
ALTER TABLE public."users" ADD CONSTRAINT "users_job_id" FOREIGN KEY ("job_id") REFERENCES public.jobs(id);
ALTER TABLE public."users" ADD CONSTRAINT "users_location_id" FOREIGN KEY ("location_id") REFERENCES public.pools(id);
ALTER TABLE public."users" ADD CONSTRAINT "users_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES public.status(id);
ALTER TABLE public."vendors" ADD CONSTRAINT "vendor_status_fkey" FOREIGN KEY ("status_id") REFERENCES public.status(id);
