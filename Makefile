COMPOSE := docker compose

up:
	$(COMPOSE) up --build -d --wait

down:
	$(COMPOSE) down

down.v:
	$(COMPOSE) down -v

ps:
	$(COMPOSE) ps

logs:
	$(COMPOSE) logs -f
