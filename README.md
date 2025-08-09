# Rent My Shade API

A Node.js backend API for an umbrella rental kiosk system. This API allows users to rent umbrellas from kiosks, process payments, and manage rental returns.

## Features

- **User Management**: Register, authenticate, and manage user accounts
- **Kiosk Management**: Manage rental kiosks and their locations
- **Umbrella Management**: Track umbrella inventory and status
- **Rental System**: Create and manage umbrella rentals
- **Payment Processing**: Handle payment transactions
- **Audit Logging**: Comprehensive event logging for all system activities
- **Database Pooling**: Optimized MySQL connections with connection pooling
- **Error Handling**: Centralized error handling with custom error classes
- **Logging**: Custom Winston logger for all system events
- **API Standards**: Consistent success and error response formats

## Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MySQL with Knex.js ORM
- **Logging**: Winston
- **Security**: Helmet, CORS, Rate Limiting
- **Validation**: Express Validator
- **Authentication**: JWT (JSON Web Tokens)

## Prerequisites

- Node.js (v16 or higher)
- MySQL (v8.0 or higher)
- npm or yarn

## Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd rent-my-shade
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment Setup**
   ```bash
   cp env.example .env
   ```
   
   Edit `.env` file with your configuration:
   ```env
   # Server Configuration
   PORT=3000
   NODE_ENV=development
   
   # Database Configuration
   DB_HOST=localhost
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=your_password
   DB_NAME=rent_my_shade
   DB_POOL_MIN=2
   DB_POOL_MAX=10
   
   # JWT Configuration
   JWT_SECRET=your_jwt_secret_key_here
   JWT_EXPIRES_IN=24h
   
   # Logging Configuration
   LOG_LEVEL=info
   LOG_FILE_PATH=logs/app.log
   ```

4. **Database Setup**
   ```bash
   # Create database
   mysql -u root -p -e "CREATE DATABASE rent_my_shade;"
   
   # Run migrations
   npm run migrate
   
   # Seed data (optional)
   npm run seed
   ```

5. **Start the server**
   ```bash
   # Development mode
   npm run dev
   
   # Production mode
   npm start
   ```

## Database Schema

### Tables

1. **users** - User accounts and profiles
2. **kiosks** - Rental kiosk locations and information
3. **umbrellas** - Umbrella inventory and status
4. **rentals** - Rental transactions and history
5. **payments** - Payment processing records
6. **audit_logs** - System event logging

### Key Relationships

- Users can have multiple rentals
- Kiosks contain multiple umbrellas
- Each rental is associated with one user, one umbrella, and one kiosk
- Payments are linked to rentals
- Audit logs track all system events

## API Endpoints

### Base URL
```
http://localhost:3000/api/v1
```

### Health Check
```
GET /health
```

### Authentication
```
POST /auth/register
POST /auth/login
POST /auth/logout
GET /auth/profile
```

### Users
```
GET /users
GET /users/:id
PUT /users/:id
DELETE /users/:id
```

### Kiosks
```
GET /kiosks
GET /kiosks/:id
GET /kiosks/:id/umbrellas
```

### Umbrellas
```
GET /umbrellas
GET /umbrellas/:id
GET /umbrellas/available
```

### Rentals
```
POST /rentals
GET /rentals
GET /rentals/:id
PUT /rentals/:id/return
GET /rentals/user/:userId
```

### Payments
```
POST /payments
GET /payments
GET /payments/:id
POST /payments/:id/refund
```

## Response Format

### Success Response
```json
{
  "success": true,
  "message": "Operation completed successfully",
  "data": {},
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

### Error Response
```json
{
  "success": false,
  "message": "Error description",
  "errorCode": "ERROR_CODE",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "details": {}
}
```

## Logging

The application uses Winston for logging with the following features:

- **File Logging**: Logs are written to `logs/` directory
- **Console Logging**: Development mode includes console output
- **Structured Logging**: JSON format with timestamps
- **Log Levels**: error, warn, info, debug
- **Log Rotation**: Automatic log file rotation

### Log Files
- `logs/combined.log` - All logs
- `logs/error.log` - Error logs only

## Error Handling

The application includes comprehensive error handling:

- **Custom Error Classes**: Specific error types for different scenarios
- **Global Error Handler**: Centralized error processing
- **Validation Errors**: Input validation error handling
- **Database Errors**: Database connection and query error handling
- **Authentication Errors**: JWT and authorization error handling

## Security Features

- **Helmet**: Security headers
- **CORS**: Cross-origin resource sharing configuration
- **Rate Limiting**: API rate limiting to prevent abuse
- **Input Validation**: Request data validation
- **SQL Injection Protection**: Parameterized queries
- **JWT Authentication**: Secure token-based authentication

## Development

### Available Scripts

```bash
# Start development server
npm run dev

# Start production server
npm start

# Run database migrations
npm run migrate

# Rollback migrations
npm run migrate:rollback

# Create new migration
npm run migrate:make

# Run database seeds
npm run seed

# Run tests
npm test
```

### Project Structure

```
src/
├── config/
│   └── database.js          # Database configuration
├── database/
│   ├── migrations/          # Database migrations
│   └── seeds/              # Database seed data
├── middleware/
│   ├── errorHandler.js      # Error handling middleware
│   └── requestLogger.js     # Request logging middleware
├── routes/                  # API route handlers
├── utils/
│   ├── database.js          # Database utility functions
│   ├── logger.js            # Custom logger module
│   └── responseHandler.js   # API response standards
└── app.js                   # Main application file
```

## Testing

```bash
# Run all tests
npm test

# Run tests with coverage
npm run test:coverage

# Run specific test file
npm test -- --grep "user"
```

## Deployment

### Environment Variables

Set the following environment variables for production:

```env
NODE_ENV=production
PORT=3000
DB_HOST=your_db_host
DB_USER=your_db_user
DB_PASSWORD=your_db_password
DB_NAME=rent_my_shade
JWT_SECRET=your_secure_jwt_secret
```

### PM2 Deployment

```bash
# Install PM2
npm install -g pm2

# Start application
pm2 start src/app.js --name "rent-my-shade"

# Monitor application
pm2 monit

# View logs
pm2 logs rent-my-shade
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Ensure all tests pass
6. Submit a pull request

## License

This project is licensed under the MIT License.

## Support

For support and questions, please contact the development team or create an issue in the repository. 