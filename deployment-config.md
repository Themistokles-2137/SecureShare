# Production Deployment Configuration

## Environment Variables Required

### Database
```
DATABASE_URL=postgresql://username:password@hostname:port/database
PGHOST=hostname
PGPORT=5432
PGUSER=username
PGPASSWORD=password
PGDATABASE=database_name
```

### Application Settings
```
NODE_ENV=production
PORT=5000
MAX_FILE_SIZE=104857600
ALLOWED_ORIGINS=https://yourdomain.com
```

### Security
```
SESSION_SECRET=your-secure-random-string-here
UPLOAD_PATH=/secure/upload/directory
```

### SLO/Alert Configuration
```
ALERT_WEBHOOK_URL=https://your-alert-system.com/webhook
PAGERDUTY_API_KEY=your-pagerduty-key
SLACK_WEBHOOK_URL=your-slack-webhook
```

## Deployment Steps

### 1. Database Setup
Run the migration to create required tables:
```bash
npm run db:migrate
```

### 2. Build Application
```bash
npm run build
```

### 3. Start Production Server
```bash
npm start
```

## SLO Hard Limits Configuration

### API Latency (P95)
- **Target**: 200ms
- **Warning**: 400ms  
- **Critical**: 800ms
- **Actions**: Scale up, notify on-call, circuit breaker

### Success Rate
- **Target**: 99.5%
- **Warning**: 98.0%
- **Critical**: 95.0%
- **Actions**: Create incident, enable fallback mode

### System Uptime
- **Target**: 99.9%
- **Warning**: 99.5%
- **Critical**: 99.0%
- **Actions**: Restart service, notify on-call

### Malware Scan Response Time
- **Target**: 80ms
- **Warning**: 150ms
- **Critical**: 300ms
- **Actions**: Reduce scan depth, enable circuit breaker

### Threat Detection Rate
- **Target**: 100%
- **Warning**: 98%
- **Critical**: 95%
- **Actions**: Alert security team, review scan configuration

## Automated Actions

### Scale Up
- Triggers horizontal scaling in container orchestration
- Increases server instances based on load

### Circuit Breaker
- Temporarily rejects new requests when system is overloaded
- Protects backend from cascading failures

### Fallback Mode
- Enables basic file validation only
- Reduces system load during critical periods

### Reduce Scan Depth
- Switches to faster, lighter malware scanning
- Maintains security while improving performance

### Notify On-Call
- Sends alerts via PagerDuty, Slack, or email
- Ensures rapid response to critical issues

### Create Incident
- Automatically creates incident tickets
- Tracks SLA violations and response times

## Health Checks

### Application Health
- Endpoint: `/api/health`
- Checks: Uptime > 99%, Success rate > 95%

### Database Health
- Connection pool status
- Query response times

### External Dependencies
- Malware scanning service availability
- Alert system connectivity

## Monitoring Integration

### Metrics Export
- Prometheus metrics endpoint: `/metrics`
- Grafana dashboard configuration available

### Log Aggregation
- Structured JSON logging
- ELK stack or Datadog integration ready

### Error Tracking
- Sentry integration for error monitoring
- Performance tracking and alerting

## Security Considerations

### File Upload Security
- Strict MIME type validation
- File signature verification
- Malware scanning before storage
- Secure filename generation

### Authentication & Authorization
- Session-based authentication
- Role-based access control
- Secure cookie configuration

### Network Security
- HTTPS enforcement
- CORS configuration
- Rate limiting

## Performance Optimizations

### Caching
- Redis for session storage
- File metadata caching
- SLI metrics caching

### Database Optimization
- Connection pooling
- Query optimization
- Index configuration

### File Processing
- Async file processing
- Stream-based uploads
- Compression for large files

## Backup & Recovery

### Database Backups
- Daily automated backups
- Point-in-time recovery capability
- Cross-region backup storage

### File Storage Backups
- Incremental file backups
- Backup verification procedures
- Disaster recovery testing

## Compliance & Auditing

### Data Retention
- Configurable file retention policies
- Automated cleanup procedures
- Audit trail maintenance

### Security Auditing
- Access logging
- File operation tracking
- Security event monitoring

### Compliance Reports
- SLA compliance reporting
- Performance metrics dashboards
- Security incident reports