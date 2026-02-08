.PHONY: help build push all clean dev test

# Variables
IMAGE_NAME ?= jobflux-board
# IMAGE_TAG=$(shell git describe --abbrev=14 --tags )
IMAGE_TAG=skylee-test
REGISTRY ?= docker.io
REGISTRY_USER ?= skyleeee
FULL_IMAGE_NAME = $(REGISTRY)/$(REGISTRY_USER)/$(IMAGE_NAME):$(IMAGE_TAG)

# Build arguments

help: ## Show this help message
	@echo 'Usage: make [target]'
	@echo ''
	@echo 'Available targets:'
	@awk 'BEGIN {FS = ":.*?## "} /^[a-zA-Z_-]+:.*?## / {printf "  %-15s %s\n", $$1, $$2}' $(MAKEFILE_LIST)

build: ## Build Docker image
	@echo "Building Docker image: $(FULL_IMAGE_NAME)"
	docker build \
		-t $(FULL_IMAGE_NAME) \
		-t $(REGISTRY)/$(REGISTRY_USER)/$(IMAGE_NAME):latest \
		.
	@echo "Build complete: $(FULL_IMAGE_NAME)"

push: ## Push Docker image to registry
	@echo "Pushing Docker image: $(FULL_IMAGE_NAME)"
	docker push $(FULL_IMAGE_NAME)
	docker push $(REGISTRY)/$(REGISTRY_USER)/$(IMAGE_NAME):latest
	@echo "Push complete"

all: build push ## Build and push Docker image

clean: ## Remove local Docker images
	@echo "Removing local images..."
	docker rmi $(FULL_IMAGE_NAME) || true
	docker rmi $(REGISTRY)/$(REGISTRY_USER)/$(IMAGE_NAME):latest || true
	@echo "Clean complete"

dev: ## Run development server locally
	npm run dev

test: ## Run tests
	npm run test

test-coverage: ## Run tests with coverage
	npm run test:coverage

run: ## Run Docker container locally
	docker run -d \
		-p 3000:80 \
		--name $(IMAGE_NAME) \
		-e VITE_API_BASIC_SERVICE_BASE_URL=$(VITE_API_BASIC_SERVICE_BASE_URL) \
		-e VITE_API_COGNITIVE_SERVICE_BASE_URL=$(VITE_API_COGNITIVE_SERVICE_BASE_URL) \
		$(FULL_IMAGE_NAME)
	@echo "Container started: http://localhost:3000"

stop: ## Stop and remove Docker container
	docker stop $(IMAGE_NAME) || true
	docker rm $(IMAGE_NAME) || true
	@echo "Container stopped and removed"

logs: ## Show Docker container logs
	docker logs -f $(IMAGE_NAME)

# Example usage with custom registry and tag:
# make build IMAGE_TAG=v1.0.0 REGISTRY=ghcr.io REGISTRY_USER=myorg
# make push IMAGE_TAG=v1.0.0 REGISTRY=ghcr.io REGISTRY_USER=myorg
