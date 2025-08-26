# Ansible Automation for VOSS Exchange Rates

This directory contains Ansible playbooks and configuration for automating the setup and deployment of the VOSS Exchange Rates application.

## Directory Structure

```
ansible/
├── ansible.cfg              # Ansible configuration
├── requirements.yml         # Ansible collections requirements (Linux/macOS)
├── windows-requirements.yml # Windows-specific collections
├── local-setup.yml         # Local development setup (Linux/macOS)
├── windows-setup.yml       # Windows development setup
├── production-deploy.yml   # Production deployment playbook
├── vault-example.yml       # Example vault variables
├── group_vars/
│   └── all.yml             # Common variables
├── inventories/
│   ├── local.yml           # Local inventory (Linux/macOS)
│   ├── windows.yml         # Windows inventory
│   └── production.yml      # Production inventory
└── templates/
    ├── production.env.j2   # Production environment template
    ├── voss-exchange-rates.service.j2  # Systemd service template
    └── logrotate.j2        # Log rotation template
```

## Usage

### Prerequisites

Install Ansible and required collections:

```bash
# Install Ansible
pip install ansible

# Install required collections
cd ansible
ansible-galaxy install -r requirements.yml
```

### Local Development Setup

#### Linux/macOS

Automates installation of Docker, Node.js, Python, and application dependencies:

```bash
# Basic setup
ansible-playbook local-setup.yml

# With API key
OPENRATES_API_KEY="your-key" ansible-playbook local-setup.yml
```

#### Windows

Windows requires a separate playbook with Windows-specific modules:

```powershell
# Install Windows collections first
ansible-galaxy install -r windows-requirements.yml

# Run Windows setup
ansible-playbook -i inventories/windows.yml windows-setup.yml

# With API key
$env:OPENRATES_API_KEY="your-key"
ansible-playbook -i inventories/windows.yml windows-setup.yml
```

### Production Deployment

1. **Configure production variables:**

```bash
# Create encrypted vault file
ansible-vault create group_vars/production/vault.yml

# Add variables (see vault-example.yml for reference):
vault_openrates_api_key: "your-api-key"
production_domain: "exchange.yourdomain.com"
production_host: "your-server-ip"
```

2. **Deploy to production:**

```bash
ansible-playbook -i inventories/production.yml production-deploy.yml --ask-vault-pass
```

### What the Playbooks Do

#### Local Setup (`local-setup.yml` - Linux/macOS)

- Installs Docker, Node.js 20, Python 3.12 via system package managers
- Creates Python virtual environment
- Installs application dependencies
- Configures environment file
- Runs Django migrations

#### Windows Setup (`windows-setup.yml`)

- Installs Chocolatey package manager
- Installs Docker Desktop, Node.js 20, Python 3.12 via Chocolatey
- Updates Windows PATH environment variable
- Creates Python virtual environment (Windows paths)
- Installs application dependencies
- Configures environment file (Windows line endings)
- Runs Django migrations

#### Production Deploy (`production-deploy.yml`)

- Creates application user and directories
- Installs system dependencies and Docker
- Clones application repository
- Configures environment variables from vault
- Sets up systemd service for auto-restart
- Configures firewall rules
- Optionally sets up SSL with Let's Encrypt

### Customization

Edit the inventory files to match your environment:

- `inventories/local.yml`: Local development settings
- `inventories/production.yml`: Production server details
- `group_vars/all.yml`: Common configuration

### Security

- Production variables are encrypted with ansible-vault
- Firewall rules are automatically configured
- SSL certificates can be automatically generated
- Application runs as non-root user

**Vault password management:**

```bash
# Store vault password in file (secure this file!)
echo "your-vault-password" > .vault_pass
ansible-playbook --vault-password-file .vault_pass ...
```
