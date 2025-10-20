# Transparent and Verifiable Student Loan Disbursement and Repayment Tracker

A Clarity smart contract system for transparent and verifiable tracking of student loan disbursements and repayments on the Stacks blockchain.

## Project Overview

This project implements a decentralized system for tracking student loan transactions with full transparency and verifiability. The system ensures that all loan disbursements and repayments are recorded immutably on the blockchain, allowing all stakeholders to verify the authenticity and accuracy of loan data.

## Installation and Setup

### Prerequisites

- Node.js (version 18 or higher)
- Clarinet CLI (version 3.0.2 or higher)

### Initial Setup

1. Clone the repository:
   ```
   git clone <repository-url>
   ```

2. Install dependencies:
   ```
   npm install
   ```

3. Install Clarinet if not already installed:
   ```
   npm install -g @hirosystems/clarinet-cli
   ```

## Development Workflow

### Testing

Run unit tests using Vitest:
```
npm test
```

Generate test reports with coverage and cost analysis:
```
npm run test:report
```

Watch mode for continuous testing during development:
```
npm run test:watch
```

### Smart Contract Development

1. Create Clarity smart contracts in the `contracts/` directory
2. Write unit tests in the `tests/` directory
3. Run tests to verify contract functionality
4. Deploy contracts to a local development network or testnet

### Local Development Network

Start a local development network using Clarinet:
```
clarinet devnet start
```

This will launch a complete local Stacks network with:
- Stacks node
- Bitcoin node
- Stacks API
- Stacks Explorer
- Pre-configured accounts with STX tokens

## Project Structure

```
.
├── Clarinet.toml              # Project configuration
├── package.json              # Node.js dependencies and scripts
├── tsconfig.json             # TypeScript configuration
├── vitest.config.js          # Test framework configuration
├── contracts/                # Clarity smart contracts (to be developed)
├── settings/                 # Development network configuration
│   └── Devnet.toml          # Devnet settings and accounts
├── tests/                    # Unit tests for smart contracts (to be developed)
├── rules/                    # Clarity development guidelines
│   ├── clarity-architecture-patterns.md
│   ├── clarity-best-practices.md
│   ├── clarity-language-rules.md
│   ├── clarity-security-rules.md
│   └── clarity-testing-deployment.md
└── docs/                     # Project documentation
```

## Configuration

### Development Accounts

The project includes pre-configured accounts for local development in `settings/Devnet.toml`:

- deployer: Contract deployer account
- wallet_1 to wallet_8: Test accounts with STX tokens
- faucet: Account for distributing tokens

Each account has 100,000,000,000,000 microSTX (100 million STX) for testing purposes.

### Network Configuration

The development network is configured with:
- Bitcoin block time: 30 seconds
- Stacks block time: Follows Bitcoin
- Pre-configured PoX stacking orders for wallets 1-3

## Development Guidelines

This project follows strict development guidelines for Clarity smart contracts:

1. **Architecture Patterns**: Modular contract design with separation of concerns
2. **Best Practices**: Code organization, naming conventions, and documentation standards
3. **Language Rules**: Proper syntax and semantics for Clarity
4. **Security Rules**: Protection against common vulnerabilities and attack vectors
5. **Testing Standards**: Comprehensive unit testing and deployment guidelines

These guidelines are documented in the `rules/` directory and should be followed for all contract development.

## Usage Examples

### Testing Contracts

```bash
# Run all tests
npm test

# Run tests with coverage report
npm run test:report
```

### Deploying Contracts

```bash
# Deploy to local development network
clarinet deploy

# Deploy to testnet
clarinet deploy --testnet

# Deploy to mainnet
clarinet deploy --mainnet
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for any new functionality
5. Ensure all tests pass
6. Submit a pull request

## License

This project is licensed under the MIT License - see the LICENSE file for details.