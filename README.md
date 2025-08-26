# VOSS ZAR Exchange Rates

A full-stack web application providing real-time exchange rates from USD, EUR, and GBP to South African Rand (ZAR). Built with Django REST Framework backend and Angular frontend, deployed with Docker Compose.

## Features

- **Real-time Exchange Rates**: Get current USD/EUR/GBP to ZAR conversion rates
- **Persistent Currency Selection**: Remembers your preferred base currency
- **Professional UI**: Modern, responsive design with loading states and error handling
- **Caching**: 10-minute default (adjustable via environment config) API response caching for optimal performance
- **Production Ready**: Docker Compose deployment with Nginx reverse proxy

## Architecture

- **Backend**: Django REST Framework with ASGI/Uvicorn
- **Frontend**: Angular 20.1.0 with standalone components
- **External API**: OpenRates (exchangeratesapi.io) integration
- **Deployment**: Multi-container Docker setup with Nginx proxy
- **Database**: SQLite (suitable for this use case)

## Quick Start

### Automated Setup with Ansible

For complete instructions, see `ansible/README.md`.

#### Prerequisites

- Ansible 2.9+ installed on your control machine

**Install Ansible:**

**Linux:**

```bash
sudo apt update
sudo apt install ansible
```

**macOS:**

```bash
brew install ansible
```

**Windows:**

```bash
# Install via WSL or use Windows Subsystem for Linux
pip install ansible
```

#### Local Development Setup

**Linux/macOS:**

```bash
# Install Ansible and required collections
pip install ansible
cd ansible
ansible-galaxy install -r requirements.yml

# Basic setup (installs Docker, Node.js 20, Python 3.12, dependencies)
ansible-playbook local-setup.yml

# Setup with API key configuration
OPENRATES_API_KEY="your-api-key-here" ansible-playbook local-setup.yml
```

**Windows:**

```powershell
# Install Ansible and Windows-specific collections
pip install ansible
cd ansible
ansible-galaxy install -r windows-requirements.yml

# Basic Windows setup (installs Chocolatey, Docker Desktop, Node.js 20, Python 3.12)
ansible-playbook -i inventories/windows.yml windows-setup.yml

# Setup with API key configuration
$env:OPENRATES_API_KEY="your-api-key-here"
ansible-playbook -i inventories/windows.yml windows-setup.yml
```

#### Production Deployment

```bash
# Create encrypted production vault file
ansible-vault create ansible/group_vars/production/vault.yml

# Add your encrypted variables to the vault file:
# vault_openrates_api_key: "your-api-key"
# production_domain: "exchange.yourdomain.com"
# production_host: "your-server-ip"

# Deploy to production (sets up systemd service, firewall, SSL)
ansible-playbook -i inventories/production.yml production-deploy.yml --ask-vault-pass

# Alternative: use vault password file
echo "your-vault-password" > .vault_pass
ansible-playbook -i inventories/production.yml production-deploy.yml --vault-password-file .vault_pass
```

### Manual Prerequisites Installation

#### Linux (Ubuntu/Debian)

```bash
# Update package list
sudo apt update

# Install Docker
sudo apt install docker.io docker-compose-plugin
sudo systemctl start docker
sudo systemctl enable docker
sudo usermod -aG docker $USER

# Install Node.js 20
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install Python 3.12
sudo apt install python3.12 python3.12-venv python3-pip

# Logout and login again for Docker group membership
```

#### Windows

1. **Install Docker Desktop**:

   - Download from https://docs.docker.com/desktop/install/windows/
   - Run installer and restart computer
   - Enable WSL 2 integration if prompted
2. **Install Node.js 20**:

   - Download from https://nodejs.org/download/
   - Run the .msi installer
   - Verify: `node --version` should show v20.x.x
3. **Install Python 3.12**:

   - Download from https://www.python.org/downloads/windows/
   - Check "Add Python to PATH" during installation
   - Verify: `python --version` should show 3.12.x

#### macOS

```bash
# Install Homebrew (if not already installed)
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# Install Docker Desktop
brew install --cask docker
# Launch Docker Desktop from Applications

# Install Node.js 20
brew install node@20
brew link node@20

# Install Python 3.12
brew install python@3.12

# Verify installations
docker --version
node --version
python3.12 --version
```

### Deploy with Docker Compose

1. Clone the repository:

```bash
git clone <repository-url>
cd voss-exchange-rates
```

2. Create environment file:

**Linux/macOS:**

```bash
cp example.env .env
# Edit .env and add your OPENRATES_API_KEY
```

**Windows:**

```cmd
copy example.env .env
# Edit .env and add your OPENRATES_API_KEY
```

3. Build and run with Docker Compose:

**All Operating Systems:**

```bash
docker-compose up --build
```

4. Access the application at http://localhost:8080

### Local Development

#### Backend Setup

**Linux/macOS:**

```bash
cd backend
python3.12 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

**Windows (Command Prompt):**

```cmd
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

**Windows (PowerShell):**

```powershell
cd backend
python -m venv venv
venv\Scripts\Activate.ps1
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

#### Frontend Setup

**All Operating Systems:**

```bash
cd frontend
npm install
ng serve
```

The development frontend will be available at http://localhost:4200 with API proxy configuration.

## API Documentation

### Get Exchange Rate

```
GET /api/rate?base=<CUR>&target=<CUR>
```

**Parameters:**

- `base`: Base currency (USD, EUR, GBP)
- `target`: Target currency (currently only ZAR supported)

**Response:**

```json
{
  "base": "USD",
  "target": "ZAR", 
  "rate": 18.45,
  "provider": "openrates",
  "timestamp": 1703123456
}
```

### Health Check

```
GET /api/healthz
```

Returns `200 OK` if the service is healthy.

## Environment Variables

| Variable                 | Description                 | Default                                |
| ------------------------ | --------------------------- | -------------------------------------- |
| `OPENRATES_API_KEY`    | exchangeratesapi.io API key | Required                               |
| `OPENRATES_BASE_URL`   | External API endpoint       | `https://api.exchangeratesapi.io/v1` |
| `RATES_CACHE_SECONDS`  | Cache duration in seconds   | `600`                                |
| `DEBUG`                | Django debug mode           | `false`                              |
| `ALLOWED_HOSTS`        | Django allowed hosts        | `*`                                  |
| `CORS_ALLOWED_ORIGINS` | CORS allowed origins        | See docker-compose.yml                 |

## Development Commands

### Backend

**Linux/macOS:**

```bash
# Run development server
python manage.py runserver

# Run unit tests only (default - integration tests are skipped)
source venv/bin/activate  # Activate virtual environment first
python manage.py test     # Django test runner
pytest                    # Unit tests only (default behavior)
pytest -v                 # Verbose unit tests

# Run integration tests (requires OPENRATES_API_KEY)
export OPENRATES_API_KEY="your-api-key"
pytest -m integration -v  # Integration tests only
pytest -m integration -s  # Integration tests with output

# Run all tests (unit + integration)
pytest -m ""              # Override default marker filter
pytest --override-ini="addopts="  # Alternative way to run all tests

# Run specific test files
pytest backend/rates/tests/test_provider.py -v           # Unit tests
pytest backend/rates/tests/test_views.py -v             # View tests  
pytest backend/rates/tests/test_provider_integration.py # Integration tests

# Code formatting
black .
isort .
ruff check .

# Production server
gunicorn rates_api.asgi:application -w 1 -k uvicorn.workers.UvicornWorker --bind 0.0.0.0:8000
```

**Windows:**

```cmd
# Run development server
python manage.py runserver

# Run unit tests only (default - integration tests are skipped)
venv\Scripts\activate     # Activate virtual environment first
python manage.py test     # Django test runner
pytest                    # Unit tests only (default behavior)
pytest -v                 # Verbose unit tests

# Run integration tests (requires OPENRATES_API_KEY)
set OPENRATES_API_KEY=your-api-key
pytest -m integration -v  # Integration tests only
pytest -m integration -s  # Integration tests with output

# Run all tests (unit + integration)
pytest -m ""              # Override default marker filter

# Run specific test files
pytest backend/rates/tests/test_provider.py -v           # Unit tests
pytest backend/rates/tests/test_views.py -v             # View tests
pytest backend/rates/tests/test_provider_integration.py # Integration tests

# Code formatting
black .
isort .
ruff check .

# Production server
gunicorn rates_api.asgi:application -w 1 -k uvicorn.workers.UvicornWorker --bind 0.0.0.0:8000
```

### Frontend

```bash
# Development server
ng serve

# Build for production
ng build

# Run E2E tests (headless)
npx cypress run

# Run E2E tests (interactive GUI)
npx cypress open

# Run E2E tests with backend server auto-start
npm run e2e

# Linting
ng lint
```

### Docker Commands

```bash
# Build and run all services
docker-compose up --build

# Run specific services
docker-compose up api
docker-compose up web

# View logs
docker-compose logs api
docker-compose logs web
docker-compose logs proxy

# Stop all services
docker-compose down

# Run unit tests only (default behavior)
docker-compose run --rm api pytest -v

# Run integration tests (requires OPENRATES_API_KEY in .env)
docker-compose run --rm api pytest -m integration -v

# Run all tests (unit + integration)
docker-compose run --rm api pytest -m "" -v

# Run backend tests with coverage
docker-compose run --rm api pytest --cov=rates --cov-report=html

# Run specific backend test files
docker-compose run --rm api pytest rates/tests/test_provider.py -v
docker-compose run --rm api pytest rates/tests/test_views.py -v
docker-compose run --rm api pytest rates/tests/test_provider_integration.py -v
```

## Testing

The application includes comprehensive test suites with detailed documentation. See `TESTING.md` for complete testing guide.

**Test Types:**

- **Backend Unit Tests**: pytest with Django integration and HTTP mocking (default)
- **Backend Integration Tests**: Real API calls to exchangeratesapi.io (marked with `@pytest.mark.integration`)
- **Frontend E2E Tests**: Cypress with API intercepts

### Test Configuration

The project uses pytest markers to separate test types:

- **Unit tests**: Run by default with `pytest` (integration tests are automatically skipped)
- **Integration tests**: Require `pytest -m integration` and valid `OPENRATES_API_KEY`
- **All tests**: Use `pytest -m ""` to run both unit and integration tests

### Quick Test Commands

**Recommended: Docker (All Platforms)**

```bash
# Unit tests only (default - safe for CI/CD)
docker-compose run --rm api pytest -v

# Integration tests (requires API key in .env)
docker-compose run --rm api pytest -m integration -v

# All tests (unit + integration)
docker-compose run --rm api pytest -m "" -v

# Backend tests with coverage
docker-compose run --rm api pytest --cov=rates --cov-report=html -v

# Specific test files
docker-compose run --rm api pytest rates/tests/test_provider.py -v           # Unit tests
docker-compose run --rm api pytest rates/tests/test_views.py -v             # Unit tests
docker-compose run --rm api pytest rates/tests/test_provider_integration.py # Integration tests

# Frontend E2E tests
cd frontend && npx cypress run       # Headless
cd frontend && npx cypress open     # Interactive GUI
cd frontend && npm run e2e           # With auto-start backend
```

**Local Development**

**Linux/macOS:**

```bash
# Backend (requires virtual environment)
cd backend
source venv/bin/activate

# Unit tests only (default)
python manage.py test          # Django test runner
pytest                         # Unit tests via pytest
pytest -v                      # Verbose unit tests

# Integration tests (requires API key)
export OPENRATES_API_KEY="your-key"
pytest -m integration -v      # Integration tests only

# All tests
pytest -m "" -v               # Both unit and integration

# Frontend E2E tests
cd frontend
npx cypress run               # Headless E2E tests
npx cypress open              # Interactive E2E tests
npm run e2e                   # E2E tests with backend auto-start
```

**Windows:**

```cmd
# Backend (requires virtual environment)
cd backend
venv\Scripts\activate

# Unit tests only (default)
python manage.py test          # Django test runner
pytest                         # Unit tests via pytest
pytest -v                      # Verbose unit tests

# Integration tests (requires API key)
set OPENRATES_API_KEY=your-key
pytest -m integration -v      # Integration tests only

# All tests
pytest -m "" -v               # Both unit and integration

# Frontend E2E tests
cd frontend
npx cypress run               # Headless E2E tests
npx cypress open              # Interactive E2E tests
npm run e2e                   # E2E tests with backend auto-start
```

### Test Coverage

- **Backend Unit Tests**: Provider logic, API endpoints, error handling, caching (with mocked HTTP responses)
- **Backend Integration Tests**: Real API calls to exchangeratesapi.io, quota handling, cross-currency conversion mathematics
- **Frontend E2E Tests**: Complete user scenarios, error states, persistence, accessibility, responsive design

### Notes for Testing

- **Unit tests are safe for CI/CD**: They use mocked responses and don't consume API quota
- **Integration tests require valid API key**: Set `OPENRATES_API_KEY` environment variable
- **Integration tests consume API quota:** free tier (100 requests/month)
- **Free tier limitations**: Only EUR base currency supported, cross-currency conversions calculated via EUR
- **Frontend testing**: Uses Cypress for comprehensive E2E testing, no separate unit tests

### API Limitations

The free tier of exchangeratesapi.io has limitations:

- 100 requests per month
- Only supports EUR as base currency
- The application handles currency conversion mathematics internally
