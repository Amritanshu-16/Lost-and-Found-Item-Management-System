const http = require('http');

const API_URL = 'http://localhost:5000/api';

async function request(path, method, data = null, token = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(API_URL + path);
    const options = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      method: method,
      headers: {
        'Content-Type': 'application/json',
      }
    };
    if (token) options.headers['Authorization'] = `Bearer ${token}`;
    if (data) options.headers['Content-Length'] = Buffer.byteLength(JSON.stringify(data));

    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(body) });
        } catch (e) {
          resolve({ status: res.statusCode, data: body });
        }
      });
    });

    req.on('error', reject);
    if (data) req.write(JSON.stringify(data));
    req.end();
  });
}

async function runTests() {
  console.log('--- Starting API Tests ---');
  let token = null;
  const testEmail = `testuser_${Date.now()}@test.com`;

  try {
    console.log('1. Testing Registration...');
    const regRes = await request('/register', 'POST', {
      name: 'Test User',
      email: testEmail,
      password: 'password123'
    });
    console.log(`Status: ${regRes.status}`, regRes.data);
    if (regRes.status !== 201) throw new Error('Registration failed');

    console.log('\n2. Testing Login...');
    const loginRes = await request('/login', 'POST', {
      email: testEmail,
      password: 'password123'
    });
    console.log(`Status: ${loginRes.status}`, loginRes.data);
    if (loginRes.status !== 200 || !loginRes.data.token) throw new Error('Login failed');
    token = loginRes.data.token;

    console.log('\n3. Testing Add Item...');
    const addItemRes = await request('/items', 'POST', {
      itemName: 'Test Laptop',
      description: 'Lost silver MacBook',
      type: 'Lost',
      location: 'Library',
      date: new Date().toISOString(),
      contactInfo: '123-456-7890'
    }, token);
    console.log(`Status: ${addItemRes.status}`, addItemRes.data);
    if (addItemRes.status !== 201) throw new Error('Add item failed');
    const itemId = addItemRes.data._id;

    console.log('\n4. Testing Get All Items...');
    const getRes = await request('/items', 'GET');
    console.log(`Status: ${getRes.status}, Total items: ${getRes.data.length}`);
    if (getRes.status !== 200) throw new Error('Get items failed');

    console.log('\n5. Testing Search Item...');
    const searchRes = await request('/items/search?name=Laptop', 'GET');
    console.log(`Status: ${searchRes.status}, Matches found: ${searchRes.data.length}`);
    if (searchRes.status !== 200) throw new Error('Search failed');

    console.log('\n6. Testing Delete Item...');
    const deleteRes = await request(`/items/${itemId}`, 'DELETE', null, token);
    console.log(`Status: ${deleteRes.status}`, deleteRes.data);
    if (deleteRes.status !== 200) throw new Error('Delete item failed');

    console.log('\n--- ALL TESTS PASSED SUCCESSFULLY! ---');
  } catch (error) {
    console.error('\nTest Failed:', error.message);
  }
}

runTests();
