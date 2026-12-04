COMPOSE := docker compose

up:
	$(COMPOSE) up --build -d --wait

down:
	$(COMPOSE) down

down.v:
	$(COMPOSE) down -v

ps:
	$(COMPOSE) ps

# Fresh throwaway stack on random host ports, removed afterwards.
TEST := API_PORT=0 DB_PORT=0 DEMO_PORT=0 docker compose -p billing-test

test:
	$(TEST) up --build -d --wait
	$(TEST) exec -T server pnpm test; code=$$?; $(TEST) down -v; exit $$code

logs:
	$(COMPOSE) logs -f
