--
-- PostgreSQL database dump
--

\restrict Gd9xGvPVjvMsJX2ilyATKhh3waXKpu0Ntd1SmrsbORUuDCNaA0gK1wjpxq3VLko

-- Dumped from database version 16.15 (Homebrew)
-- Dumped by pg_dump version 16.15 (Homebrew)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: Role; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."Role" AS ENUM (
    'ADMIN',
    'USER'
);


--
-- Name: prevent_category_cycle(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.prevent_category_cycle() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
  PERFORM pg_advisory_xact_lock(734918210);
  IF NEW."parentId" IS NOT NULL THEN
    IF NEW."parentId" = NEW.id OR EXISTS (
      WITH RECURSIVE ancestors AS (
        SELECT id, "parentId" FROM "Category" WHERE id = NEW."parentId"
        UNION
        SELECT c.id, c."parentId" FROM "Category" c JOIN ancestors a ON c.id = a."parentId"
      ) SELECT 1 FROM ancestors WHERE id = NEW.id
    ) THEN
      RAISE EXCEPTION 'Category hierarchy cannot contain cycles' USING ERRCODE = '23514';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: Category; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Category" (
    id uuid NOT NULL,
    name character varying(100) NOT NULL,
    "parentId" uuid,
    "createdAt" timestamp(3) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) with time zone NOT NULL,
    CONSTRAINT "Category_nonempty_name" CHECK ((length(btrim((name)::text)) > 0))
);


--
-- Name: Event; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Event" (
    id uuid NOT NULL,
    title character varying(200) NOT NULL,
    description text NOT NULL,
    "userId" uuid NOT NULL,
    "categoryId" uuid NOT NULL,
    "publishAt" timestamp(3) with time zone NOT NULL,
    timezone character varying(100) NOT NULL,
    "deletedAt" timestamp(3) with time zone,
    "createdAt" timestamp(3) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) with time zone NOT NULL
);


--
-- Name: EventMedia; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."EventMedia" (
    id uuid NOT NULL,
    "eventId" uuid NOT NULL,
    "originalName" text NOT NULL,
    "fileName" text NOT NULL,
    "filePath" text NOT NULL,
    "mimeType" text NOT NULL,
    "fileSize" integer NOT NULL,
    "createdAt" timestamp(3) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: FileCleanup; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."FileCleanup" (
    id uuid NOT NULL,
    "fileName" text NOT NULL,
    attempts integer DEFAULT 0 NOT NULL,
    "createdAt" timestamp(3) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: Session; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Session" (
    id uuid NOT NULL,
    "userId" uuid NOT NULL,
    "expiresAt" timestamp(3) with time zone NOT NULL,
    "createdAt" timestamp(3) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) with time zone NOT NULL
);


--
-- Name: User; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."User" (
    id uuid NOT NULL,
    username character varying(80) NOT NULL,
    "passwordHash" text NOT NULL,
    name character varying(120) NOT NULL,
    role public."Role" DEFAULT 'USER'::public."Role" NOT NULL,
    "createdAt" timestamp(3) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) with time zone NOT NULL
);


--
-- Name: _prisma_migrations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public._prisma_migrations (
    id character varying(36) NOT NULL,
    checksum character varying(64) NOT NULL,
    finished_at timestamp with time zone,
    migration_name character varying(255) NOT NULL,
    logs text,
    rolled_back_at timestamp with time zone,
    started_at timestamp with time zone DEFAULT now() NOT NULL,
    applied_steps_count integer DEFAULT 0 NOT NULL
);


--
-- Data for Name: Category; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."Category" (id, name, "parentId", "createdAt", "updatedAt") FROM stdin;
d8f354cb-b016-48b9-8ab0-7b86ae3e8d8d	Technology	\N	2026-12-29 22:45:34.733+05:30	2026-12-29 22:45:34.733+05:30
de4f3aab-8511-4705-ae2a-158e677a0076	Web Development	d8f354cb-b016-48b9-8ab0-7b86ae3e8d8d	2026-12-29 22:45:34.735+05:30	2026-12-29 22:45:34.735+05:30
76be58b2-40c5-40a9-981e-d8849d0e3f25	Node.js	de4f3aab-8511-4705-ae2a-158e677a0076	2026-12-29 22:45:34.737+05:30	2026-12-29 22:45:34.737+05:30
c5d722c0-ed3e-414f-9a9d-e432fbf41039	React.js	de4f3aab-8511-4705-ae2a-158e677a0076	2026-12-29 22:45:34.737+05:30	2026-12-29 22:45:34.737+05:30
4c097acd-3daa-438a-b7f8-df7cf3e99a98	Artificial Intelligence	d8f354cb-b016-48b9-8ab0-7b86ae3e8d8d	2026-12-29 22:45:34.738+05:30	2026-12-29 22:45:34.738+05:30
4ce6aec8-d262-4738-a526-9defac1a2a36	Sports	\N	2026-12-29 22:45:34.738+05:30	2026-12-29 22:45:34.738+05:30
130f5d7c-892b-4b21-ab7e-2c262da3cbf2	Cricket	4ce6aec8-d262-4738-a526-9defac1a2a36	2026-12-29 22:45:34.739+05:30	2026-12-29 22:45:34.739+05:30
69c3863d-8efb-4413-9850-3ca0fc94d226	T20	130f5d7c-892b-4b21-ab7e-2c262da3cbf2	2026-12-29 22:45:34.739+05:30	2026-12-29 22:45:34.739+05:30
15d968a1-6be4-406b-9b21-820f9a7917da	ODI	130f5d7c-892b-4b21-ab7e-2c262da3cbf2	2026-12-29 22:45:34.74+05:30	2026-12-29 22:45:34.74+05:30
8532cf8a-86bc-42d6-9595-37a8208b331b	Football	4ce6aec8-d262-4738-a526-9defac1a2a36	2026-12-29 22:45:34.74+05:30	2026-12-29 22:45:34.74+05:30
47b98623-7650-4ea3-81a2-7ef54b4c4800	Community	\N	2026-12-29 22:45:34.741+05:30	2026-12-29 22:45:34.741+05:30
10472ea7-c08b-49a3-b750-9e6498aec9b0	Design	\N	2026-12-29 22:45:34.741+05:30	2026-12-29 22:45:34.741+05:30
3aa9362a-7686-49f4-bb18-9c9c12e5f980	Music	\N	2026-12-29 22:45:34.742+05:30	2026-12-29 22:45:34.742+05:30
\.


--
-- Data for Name: Event; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."Event" (id, title, description, "userId", "categoryId", "publishAt", timezone, "deletedAt", "createdAt", "updatedAt") FROM stdin;
00000000-0000-4000-8000-000000000001	Community makers meetup	Connect with local creators, share ideas, and build something meaningful together.	00ccc9c0-e234-4ae2-9755-3420633230fa	47b98623-7650-4ea3-81a2-7ef54b4c4800	2026-12-29 22:22:31.755+05:30	Asia/Kolkata	\N	2026-12-29 22:45:34.743+05:30	2026-12-30 22:22:31.756+05:30
00000000-0000-4000-8000-000000000002	Designing for everyone	An open conversation about accessible products and thoughtful design.	2820ef75-2ac4-4546-9aa9-7a9c6396ef5b	10472ea7-c08b-49a3-b750-9e6498aec9b0	2026-12-28 22:22:31.755+05:30	Asia/Kolkata	\N	2026-12-29 22:45:34.746+05:30	2026-12-30 22:22:31.759+05:30
00000000-0000-4000-8000-000000000003	Node.js engineering forum	Practical talks on resilient APIs, testing, and modern backend engineering.	e9e0f73b-045e-4ff8-8aab-3c13fcd1772e	de4f3aab-8511-4705-ae2a-158e677a0076	2026-12-27 22:22:31.755+05:30	Asia/Kolkata	\N	2026-12-29 22:45:34.748+05:30	2026-12-30 22:22:31.759+05:30
00000000-0000-4000-8000-000000000004	An evening of live music	A community showcase of local musicians, good company, and new connections.	00ccc9c0-e234-4ae2-9755-3420633230fa	3aa9362a-7686-49f4-bb18-9c9c12e5f980	2027-01-02 22:22:31.755+05:30	Asia/Kolkata	\N	2026-12-29 22:45:34.749+05:30	2026-12-30 22:22:31.76+05:30
00000000-0000-4000-8000-000000000005	Future of the web workshop	A hands-on session exploring the next wave of web development.	2820ef75-2ac4-4546-9aa9-7a9c6396ef5b	d8f354cb-b016-48b9-8ab0-7b86ae3e8d8d	2027-01-06 22:22:31.755+05:30	Asia/Kolkata	\N	2026-12-29 22:45:34.75+05:30	2026-12-30 22:22:31.76+05:30
00000000-0000-4000-8000-000000000006	Winter cricket gathering	A friendly cricket meetup for players of all skill levels.	e9e0f73b-045e-4ff8-8aab-3c13fcd1772e	130f5d7c-892b-4b21-ab7e-2c262da3cbf2	2026-12-29 22:22:31.755+05:30	Asia/Kolkata	2026-12-30 22:22:31.755+05:30	2026-12-29 22:45:34.752+05:30	2026-12-30 22:22:31.761+05:30
\.


--
-- Data for Name: EventMedia; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."EventMedia" (id, "eventId", "originalName", "fileName", "filePath", "mimeType", "fileSize", "createdAt") FROM stdin;
9dcaaec6-3d49-4294-9855-568ffc9d0644	00000000-0000-4000-8000-000000000001	banner-community.png	d78096cc-9165-4d8a-8131-7eb4c791531b.png	d78096cc-9165-4d8a-8131-7eb4c791531b.png	image/png	11382	2026-12-29 22:45:34.746+05:30
52abac34-0ac9-4b71-8849-8c4c7f9c7005	00000000-0000-4000-8000-000000000002	banner-design.png	a93c0424-1ba0-40f6-bd62-60d3ec3679cf.png	a93c0424-1ba0-40f6-bd62-60d3ec3679cf.png	image/png	11527	2026-12-29 22:45:34.747+05:30
2f48d4b1-7e6e-411c-9c00-30be0e3e18a8	00000000-0000-4000-8000-000000000003	banner-tech.png	ce2c8800-9bb9-4417-9af2-c558da91cf89.png	ce2c8800-9bb9-4417-9af2-c558da91cf89.png	image/png	11213	2026-12-29 22:45:34.749+05:30
03c48a09-e0b4-4072-acb2-aed978fa0d39	00000000-0000-4000-8000-000000000004	banner-music.png	40cb8b5f-3881-4835-8b03-4b89c3095d85.png	40cb8b5f-3881-4835-8b03-4b89c3095d85.png	image/png	11201	2026-12-29 22:45:34.75+05:30
c9226347-13a8-4d49-9130-105b74d39d6a	00000000-0000-4000-8000-000000000005	banner-tech.png	0b5ddfc4-7cfb-4dd2-a845-35bab95632de.png	0b5ddfc4-7cfb-4dd2-a845-35bab95632de.png	image/png	11213	2026-12-29 22:45:34.752+05:30
c67b3656-d5c0-479d-8ab7-d9fe2eb729c1	00000000-0000-4000-8000-000000000006	banner-community.png	bb76364e-e868-44bf-89b4-7c89ccdaf0e4.png	bb76364e-e868-44bf-89b4-7c89ccdaf0e4.png	image/png	11382	2026-12-29 22:45:34.753+05:30
\.


--
-- Data for Name: FileCleanup; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."FileCleanup" (id, "fileName", attempts, "createdAt") FROM stdin;
\.


--
-- Data for Name: Session; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."Session" (id, "userId", "expiresAt", "createdAt", "updatedAt") FROM stdin;
\.


--
-- Data for Name: User; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."User" (id, username, "passwordHash", name, role, "createdAt", "updatedAt") FROM stdin;
2820ef75-2ac4-4546-9aa9-7a9c6396ef5b	admin	$2b$12$6oeObJ1WzsyJWarzTq.2p..lCeQz1EMX57lBY.k5xgyRZ7RfBQBq2	Alex Morgan	ADMIN	2026-12-29 22:45:34.228+05:30	2026-12-30 22:22:31.242+05:30
00ccc9c0-e234-4ae2-9755-3420633230fa	user	$2b$12$MnWA.nApIrfwdkU/oqCK4ORkoEmQtzO3dmXZQE4D3jDHPJTGu2302	Jordan Lee	USER	2026-12-29 22:45:34.483+05:30	2026-12-30 22:22:31.497+05:30
e9e0f73b-045e-4ff8-8aab-3c13fcd1772e	user2	$2b$12$ztEznPy8NE5s5i1s/U/OXenqUy4Xf/NQcj6OUYINYH0BiWdFUdhg2	Sam Rivera	USER	2026-12-29 22:45:34.731+05:30	2026-12-30 22:22:31.749+05:30
\.


--
-- Data for Name: _prisma_migrations; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public._prisma_migrations (id, checksum, finished_at, migration_name, logs, rolled_back_at, started_at, applied_steps_count) FROM stdin;
50838634-88a5-4a91-9057-17e4e64d925f	e6493dc49291148ecfee60b719881d5dadcf39192c02f836935aeafe72ecfc66	2026-12-29 22:45:33.342906+05:30	20261229000100_initial	\N	\N	2026-12-29 22:45:33.322914+05:30	1
\.


--
-- Name: Category Category_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Category"
    ADD CONSTRAINT "Category_pkey" PRIMARY KEY (id);


--
-- Name: EventMedia EventMedia_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."EventMedia"
    ADD CONSTRAINT "EventMedia_pkey" PRIMARY KEY (id);


--
-- Name: Event Event_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Event"
    ADD CONSTRAINT "Event_pkey" PRIMARY KEY (id);


--
-- Name: FileCleanup FileCleanup_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."FileCleanup"
    ADD CONSTRAINT "FileCleanup_pkey" PRIMARY KEY (id);


--
-- Name: Session Session_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Session"
    ADD CONSTRAINT "Session_pkey" PRIMARY KEY (id);


--
-- Name: User User_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."User"
    ADD CONSTRAINT "User_pkey" PRIMARY KEY (id);


--
-- Name: _prisma_migrations _prisma_migrations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public._prisma_migrations
    ADD CONSTRAINT _prisma_migrations_pkey PRIMARY KEY (id);


--
-- Name: Category_parentId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Category_parentId_idx" ON public."Category" USING btree ("parentId");


--
-- Name: Category_root_name_unique; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "Category_root_name_unique" ON public."Category" USING btree (lower(btrim((name)::text))) WHERE ("parentId" IS NULL);


--
-- Name: Category_sibling_name_unique; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "Category_sibling_name_unique" ON public."Category" USING btree ("parentId", lower(btrim((name)::text))) WHERE ("parentId" IS NOT NULL);


--
-- Name: EventMedia_eventId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "EventMedia_eventId_idx" ON public."EventMedia" USING btree ("eventId");


--
-- Name: EventMedia_fileName_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "EventMedia_fileName_key" ON public."EventMedia" USING btree ("fileName");


--
-- Name: Event_categoryId_publishAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Event_categoryId_publishAt_idx" ON public."Event" USING btree ("categoryId", "publishAt");


--
-- Name: Event_deletedAt_publishAt_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Event_deletedAt_publishAt_id_idx" ON public."Event" USING btree ("deletedAt", "publishAt", id);


--
-- Name: Event_userId_deletedAt_publishAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Event_userId_deletedAt_publishAt_idx" ON public."Event" USING btree ("userId", "deletedAt", "publishAt");


--
-- Name: FileCleanup_fileName_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "FileCleanup_fileName_key" ON public."FileCleanup" USING btree ("fileName");


--
-- Name: Session_userId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "Session_userId_key" ON public."Session" USING btree ("userId");


--
-- Name: User_username_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "User_username_key" ON public."User" USING btree (username);


--
-- Name: Category Category_prevent_cycle; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER "Category_prevent_cycle" BEFORE INSERT OR UPDATE OF "parentId" ON public."Category" FOR EACH ROW EXECUTE FUNCTION public.prevent_category_cycle();


--
-- Name: Category Category_parentId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Category"
    ADD CONSTRAINT "Category_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES public."Category"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: EventMedia EventMedia_eventId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."EventMedia"
    ADD CONSTRAINT "EventMedia_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES public."Event"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Event Event_categoryId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Event"
    ADD CONSTRAINT "Event_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES public."Category"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: Event Event_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Event"
    ADD CONSTRAINT "Event_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: Session Session_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Session"
    ADD CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

\unrestrict Gd9xGvPVjvMsJX2ilyATKhh3waXKpu0Ntd1SmrsbORUuDCNaA0gK1wjpxq3VLko
