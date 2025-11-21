const http = require('http');

const options = {
  hostname: 'localhost',
  port: 3000,
  path: '/graphql',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 3000,
};

const healthCheck = http.request(options, (res) => {
  console.log(`Health check status: ${res.statusCode}`);
  if (res.statusCode === 200 || res.statusCode === 400) {
    // 400 is acceptable for GraphQL endpoint without proper query
    process.exit(0);
  } else {
    process.exit(1);
  }
});

healthCheck.on('error', (err) => {
  console.error('Health check failed:', err.message);
  process.exit(1);
});

healthCheck.on('timeout', () => {
  console.error('Health check timeout');
  healthCheck.destroy();
  process.exit(1);
});

// Send a simple introspection query
healthCheck.write(JSON.stringify({
  query: '{ __schema { types { name } } }'
}));

healthCheck.end();
