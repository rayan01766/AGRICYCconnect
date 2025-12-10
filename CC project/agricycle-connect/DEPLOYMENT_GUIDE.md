# AgriCycle Connect - Complete Deployment Guide

## Table of Contents
1. [Local Development Setup](#local-development-setup)
2. [Docker Setup](#docker-setup)
3. [Kubernetes Deployment](#kubernetes-deployment)
4. [Troubleshooting](#troubleshooting)
5. [Quick Start Commands](#quick-start-commands)

---

## Local Development Setup

### Prerequisites
- Node.js 18+ installed
- PostgreSQL 15 installed OR Docker
- npm or yarn

### Step 1: Clone & Navigate
```bash
cd /home/rayan/Downloads/CC\ project\ \(2\)/CC\ project/agricycle-connect
```

### Step 2: Start PostgreSQL (with Docker - Recommended)
```bash
# Create PostgreSQL container
docker run --name agricycle-postgres -e POSTGRES_PASSWORD=password -p 5432:5432 -d postgres:15

# Wait 10-15 seconds for container to fully start

# Create database
docker exec -it agricycle-postgres psql -U postgres -c "CREATE DATABASE agricycle_connect;"

# Import schema
cat schema.sql | docker exec -i agricycle-postgres psql -U postgres -d agricycle_connect

# Verify tables were created
docker exec agricycle-postgres psql -U postgres -d agricycle_connect -c "\dt"
# Output should show: users, waste_listings tables
```

### Step 3: Setup Backend

```bash
cd backend

# Create .env file
cat > .env << 'EOF'
DATABASE_URL=postgresql://postgres:password@localhost:5432/agricycle_connect
JWT_SECRET=your_secret_key
PORT=5000
CORS_ORIGIN=http://localhost:3000
NODE_ENV=development
EOF

# Install dependencies
npm install

# Start backend (keep terminal open)
npm run dev
```

Expected output:
```
Server running on port 5000
Connected to PostgreSQL
[nodemon] watching path(s): *.*
```

### Step 4: Setup Frontend (New Terminal)

```bash
cd frontend

# Create .env.local file
cat > .env.local << 'EOF'
NEXT_PUBLIC_API_URL=http://localhost:5000/api
EOF

# Install dependencies
npm install

# Start frontend (keep terminal open)
npm run dev
```

Expected output:
```
> ready - started server on 0.0.0.0:3000, url: http://localhost:3000
```

### Step 5: Access Application

Open browser: `http://localhost:3000`

---

## Docker Setup

### Create Dockerfiles

#### Backend Dockerfile
Create `backend/Dockerfile`:

```dockerfile
FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm install

# Copy application code
COPY . .

# Expose port
EXPOSE 5000

# Start server
CMD ["npm", "run", "dev"]
```

#### Frontend Dockerfile
Create `frontend/Dockerfile`:

```dockerfile
# Build stage
FROM node:18-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

# Build Next.js for production
RUN npm run build

# Production stage
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install --production

# Copy built files from builder
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public

EXPOSE 3000

CMD ["npm", "start"]
```

### Docker Compose Setup

Create `docker-compose.yml` in root directory:

```yaml
version: '3.8'

services:
  # PostgreSQL Database
  postgres:
    image: postgres:15
    container_name: agricycle-postgres
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: password
      POSTGRES_DB: agricycle_connect
    ports:
      - "5432:5432"
    volumes:
      - ./schema.sql:/docker-entrypoint-initdb.d/schema.sql
      - postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 10s
      timeout: 5s
      retries: 5
    networks:
      - agricycle-network

  # Backend API
  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile
    container_name: agricycle-backend
    ports:
      - "5000:5000"
    environment:
      DATABASE_URL: postgresql://postgres:password@postgres:5432/agricycle_connect
      JWT_SECRET: your_secret_key
      PORT: 5000
      CORS_ORIGIN: http://localhost:3000
      NODE_ENV: development
    depends_on:
      postgres:
        condition: service_healthy
    volumes:
      - ./backend:/app
      - /app/node_modules
    networks:
      - agricycle-network
    command: npm run dev

  # Frontend
  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile
    container_name: agricycle-frontend
    ports:
      - "3000:3000"
    environment:
      NEXT_PUBLIC_API_URL: http://backend:5000/api
    depends_on:
      - backend
    volumes:
      - ./frontend:/app
      - /app/node_modules
      - /app/.next
    networks:
      - agricycle-network

volumes:
  postgres_data:
    driver: local

networks:
  agricycle-network:
    driver: bridge
```

### Run with Docker Compose

```bash
# Start all containers
docker-compose up -d

# View logs
docker-compose logs -f

# View specific service logs
docker-compose logs -f backend
docker-compose logs -f frontend
docker-compose logs -f postgres

# Stop all containers
docker-compose down

# Stop and remove volumes
docker-compose down -v
```

---

## Kubernetes Deployment

### Prerequisites
- Docker images pushed to registry (Docker Hub, AWS ECR, etc)
- Kubernetes cluster running (Minikube, AWS EKS, Google GKE, Azure AKS)
- kubectl configured

### Create Kubernetes Manifests Directory

```bash
mkdir -p k8s
```

### 1. PostgreSQL PVC (Persistent Volume Claim)

Create `k8s/postgres-pvc.yaml`:

```yaml
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: postgres-pvc
  namespace: agricycle
spec:
  accessModes:
    - ReadWriteOnce
  resources:
    requests:
      storage: 10Gi
```

### 2. PostgreSQL ConfigMap

Create `k8s/postgres-configmap.yaml`:

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: postgres-config
  namespace: agricycle
data:
  POSTGRES_DB: agricycle_connect
  init-schema.sql: |
    CREATE TABLE users (
      id SERIAL PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      email VARCHAR(150) UNIQUE NOT NULL,
      password VARCHAR(255) NOT NULL,
      role VARCHAR(20) NOT NULL CHECK(role IN ('farmer','company','admin')),
      phone VARCHAR(20),
      created_at TIMESTAMP DEFAULT NOW()
    );
    CREATE TABLE waste_listings (
      id SERIAL PRIMARY KEY,
      farmer_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      type VARCHAR(100) NOT NULL,
      quantity VARCHAR(50) NOT NULL,
      price DECIMAL(10,2) NOT NULL,
      location VARCHAR(200) NOT NULL,
      image_url TEXT,
      status VARCHAR(20) DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected')),
      created_at TIMESTAMP DEFAULT NOW()
    );
    CREATE INDEX idx_waste_status ON waste_listings(status);
    CREATE INDEX idx_waste_type ON waste_listings(type);
    CREATE INDEX idx_waste_location ON waste_listings(location);
```

### 3. PostgreSQL Secret

Create `k8s/postgres-secret.yaml`:

```yaml
apiVersion: v1
kind: Secret
metadata:
  name: postgres-secret
  namespace: agricycle
type: Opaque
stringData:
  POSTGRES_USER: postgres
  POSTGRES_PASSWORD: your-secure-password-here
```

### 4. PostgreSQL Deployment

Create `k8s/postgres-deployment.yaml`:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: postgres
  namespace: agricycle
spec:
  replicas: 1
  selector:
    matchLabels:
      app: postgres
  template:
    metadata:
      labels:
        app: postgres
    spec:
      containers:
      - name: postgres
        image: postgres:15
        ports:
        - containerPort: 5432
        envFrom:
        - configMapRef:
            name: postgres-config
        - secretRef:
            name: postgres-secret
        volumeMounts:
        - name: postgres-storage
          mountPath: /var/lib/postgresql/data
        - name: init-script
          mountPath: /docker-entrypoint-initdb.d
        livenessProbe:
          exec:
            command:
            - /bin/sh
            - -c
            - pg_isready -U postgres
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          exec:
            command:
            - /bin/sh
            - -c
            - pg_isready -U postgres
          initialDelaySeconds: 10
          periodSeconds: 5
      volumes:
      - name: postgres-storage
        persistentVolumeClaim:
          claimName: postgres-pvc
      - name: init-script
        configMap:
          name: postgres-config
          items:
          - key: init-schema.sql
            path: init.sql
```

### 5. PostgreSQL Service

Create `k8s/postgres-service.yaml`:

```yaml
apiVersion: v1
kind: Service
metadata:
  name: postgres-service
  namespace: agricycle
spec:
  selector:
    app: postgres
  ports:
  - protocol: TCP
    port: 5432
    targetPort: 5432
  type: ClusterIP
```

### 6. Backend ConfigMap

Create `k8s/backend-configmap.yaml`:

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: backend-config
  namespace: agricycle
data:
  PORT: "5000"
  CORS_ORIGIN: http://localhost:3000
  NODE_ENV: production
```

### 7. Backend Secret

Create `k8s/backend-secret.yaml`:

```yaml
apiVersion: v1
kind: Secret
metadata:
  name: backend-secret
  namespace: agricycle
type: Opaque
stringData:
  JWT_SECRET: your-jwt-secret-key-here
  DATABASE_URL: postgresql://postgres:your-secure-password-here@postgres-service:5432/agricycle_connect
```

### 8. Backend Deployment

Create `k8s/backend-deployment.yaml`:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: backend
  namespace: agricycle
spec:
  replicas: 3
  selector:
    matchLabels:
      app: backend
  template:
    metadata:
      labels:
        app: backend
    spec:
      containers:
      - name: backend
        image: your-registry/agricycle-backend:latest
        imagePullPolicy: Always
        ports:
        - containerPort: 5000
        envFrom:
        - configMapRef:
            name: backend-config
        - secretRef:
            name: backend-secret
        resources:
          requests:
            memory: "128Mi"
            cpu: "100m"
          limits:
            memory: "512Mi"
            cpu: "500m"
        livenessProbe:
          httpGet:
            path: /
            port: 5000
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /
            port: 5000
          initialDelaySeconds: 10
          periodSeconds: 5
```

### 9. Backend Service

Create `k8s/backend-service.yaml`:

```yaml
apiVersion: v1
kind: Service
metadata:
  name: backend-service
  namespace: agricycle
spec:
  selector:
    app: backend
  ports:
  - protocol: TCP
    port: 5000
    targetPort: 5000
  type: LoadBalancer
```

### 10. Frontend Deployment

Create `k8s/frontend-deployment.yaml`:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: frontend
  namespace: agricycle
spec:
  replicas: 2
  selector:
    matchLabels:
      app: frontend
  template:
    metadata:
      labels:
        app: frontend
    spec:
      containers:
      - name: frontend
        image: your-registry/agricycle-frontend:latest
        imagePullPolicy: Always
        ports:
        - containerPort: 3000
        env:
        - name: NEXT_PUBLIC_API_URL
          value: http://backend-service:5000/api
        resources:
          requests:
            memory: "128Mi"
            cpu: "100m"
          limits:
            memory: "512Mi"
            cpu: "500m"
        livenessProbe:
          httpGet:
            path: /
            port: 3000
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /
            port: 3000
          initialDelaySeconds: 10
          periodSeconds: 5
```

### 11. Frontend Service

Create `k8s/frontend-service.yaml`:

```yaml
apiVersion: v1
kind: Service
metadata:
  name: frontend-service
  namespace: agricycle
spec:
  selector:
    app: frontend
  ports:
  - protocol: TCP
    port: 3000
    targetPort: 3000
  type: LoadBalancer
```

### 12. Ingress (Optional)

Create `k8s/ingress.yaml`:

```yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: agricycle-ingress
  namespace: agricycle
spec:
  ingressClassName: nginx
  rules:
  - host: agricycle.example.com
    http:
      paths:
      - path: /
        pathType: Prefix
        backend:
          service:
            name: frontend-service
            port:
              number: 3000
      - path: /api
        pathType: Prefix
        backend:
          service:
            name: backend-service
            port:
              number: 5000
```

### Deploy to Kubernetes

```bash
# Create namespace
kubectl create namespace agricycle

# Apply all manifests
kubectl apply -f k8s/ -n agricycle

# Wait for pods to be ready
kubectl wait --for=condition=ready pod -l app=postgres -n agricycle --timeout=300s

# Check status
kubectl get pods -n agricycle
kubectl get svc -n agricycle
kubectl get deployments -n agricycle

# View logs
kubectl logs -f deployment/backend -n agricycle
kubectl logs -f deployment/frontend -n agricycle
kubectl logs -f deployment/postgres -n agricycle

# Port forward (for local testing)
kubectl port-forward svc/frontend-service 3000:3000 -n agricycle &
kubectl port-forward svc/backend-service 5000:5000 -n agricycle &
```

---

## Troubleshooting

### Problem: "relation users does not exist"

**Cause**: Database schema wasn't imported

**Solution**:
```bash
# Check if tables exist
docker exec agricycle-postgres psql -U postgres -d agricycle_connect -c "\dt"

# If empty, reimport schema
cat schema.sql | docker exec -i agricycle-postgres psql -U postgres -d agricycle_connect

# Verify again
docker exec agricycle-postgres psql -U postgres -d agricycle_connect -c "\dt"
```

### Problem: CORS Error - "CORS request did not succeed"

**Cause**: Backend not running or CORS not configured

**Solution**:
```bash
# Check if backend is running
curl http://localhost:5000

# Verify .env has CORS_ORIGIN
cat backend/.env | grep CORS_ORIGIN

# Restart backend
cd backend && npm run dev
```

### Problem: "Cannot find module 'jwt-decode'" or "Cannot find module 'axios'"

**Cause**: Frontend dependencies not installed

**Solution**:
```bash
cd frontend
rm -rf node_modules package-lock.json
npm install
npm run dev
```

### Problem: WebSocket error - "Firefox can't establish connection"

**Cause**: Frontend dev server not running

**Solution**:
```bash
# Ensure frontend is running
cd frontend
rm -rf .next
npm run dev
```

### Problem: Docker PostgreSQL container won't start

**Cause**: Container already exists or port conflict

**Solution**:
```bash
# Remove old container
docker rm -f agricycle-postgres

# List running containers
docker ps

# Check port conflicts
lsof -i :5432

# Start fresh
docker run --name agricycle-postgres -e POSTGRES_PASSWORD=password -p 5432:5432 -d postgres:15
```

### Problem: Kubernetes pod stuck in CrashLoopBackOff

**Cause**: Image not found, dependencies missing, or configuration error

**Solution**:
```bash
# View pod logs
kubectl logs <pod-name> -n agricycle

# Describe pod for more details
kubectl describe pod <pod-name> -n agricycle

# Check if image exists
docker pull your-registry/agricycle-backend:latest

# Rebuild and push image
docker build -t your-registry/agricycle-backend:latest ./backend
docker push your-registry/agricycle-backend:latest

# Restart deployment
kubectl rollout restart deployment/backend -n agricycle
```

---

## Quick Start Commands

### Fresh Local Start (From Scratch)

```bash
# 1. Start database
docker run --name agricycle-postgres -e POSTGRES_PASSWORD=password -p 5432:5432 -d postgres:15
sleep 15
docker exec -it agricycle-postgres psql -U postgres -c "CREATE DATABASE agricycle_connect;"
cat schema.sql | docker exec -i agricycle-postgres psql -U postgres -d agricycle_connect

# 2. Start backend (Terminal 1)
cd backend
npm install
npm run dev

# 3. Start frontend (Terminal 2)
cd frontend
npm install
npm run dev

# 4. Open http://localhost:3000
```

### Docker Compose Start

```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop all services
docker-compose down
```

### Kubernetes Start

```bash
# Create namespace and deploy
kubectl create namespace agricycle
kubectl apply -f k8s/ -n agricycle

# Port forward
kubectl port-forward svc/frontend-service 3000:3000 -n agricycle
kubectl port-forward svc/backend-service 5000:5000 -n agricycle

# Open http://localhost:3000
```

### Stop Everything

```bash
# Docker Compose
docker-compose down -v

# Docker Manual
docker stop agricycle-postgres agricycle-backend agricycle-frontend
docker rm agricycle-postgres agricycle-backend agricycle-frontend

# Kill processes
pkill -f "npm run dev"
```

---

## Test Accounts

After signup, use these for testing:

**Farmer Account**
- Email: farmer@example.com
- Password: password123
- Role: Farmer

**Company Account**
- Email: company@example.com
- Password: password123
- Role: Company

**Admin Account**
- Email: admin@example.com
- Password: password123
- Role: Admin

---

## Environment Variables Reference

### Backend (.env)
```
DATABASE_URL=postgresql://postgres:password@localhost:5432/agricycle_connect
JWT_SECRET=your_secret_key
PORT=5000
CORS_ORIGIN=http://localhost:3000
NODE_ENV=development
```

### Frontend (.env.local)
```
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

---

## Resources

- [Node.js Documentation](https://nodejs.org/)
- [Next.js Documentation](https://nextjs.org/docs)
- [Express.js Guide](https://expressjs.com/)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)
- [Docker Documentation](https://docs.docker.com/)
- [Kubernetes Documentation](https://kubernetes.io/docs/)
- [Docker Hub](https://hub.docker.com/)

---

## Support

For issues:
1. Check the troubleshooting section above
2. Review logs: `docker-compose logs -f` or `kubectl logs`
3. Verify all services are running
4. Ensure environment variables are correct
5. Check network connectivity between services

