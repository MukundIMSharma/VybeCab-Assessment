const axios = require('axios');
const { v4: uuidv4 } = require('uuid');

const API_URL = 'http://localhost:3000';

async function runSimulation() {
  console.log('--- Starting Concurrency Simulation ---');

  // 1. Create 10 drivers
  console.log('Creating 10 drivers...');
  const drivers = [];
  for (let i = 0; i < 10; i++) {
    const res = await axios.post(`${API_URL}/drivers`, { name: `Driver ${i + 1}` });
    drivers.push(res.data);
  }

  // 2. Request a ride
  console.log('Requesting a ride...');
  const rideRes = await axios.post(`${API_URL}/rides/request`, {
    riderId: uuidv4(),
    pickupLat: 12.9716,
    pickupLng: 77.5946,
    dropoffLat: 12.9352,
    dropoffLng: 77.6245
  });
  
  const rideId = rideRes.data.id;
  console.log(`Ride requested with ID: ${rideId}`);

  // 3. Simulate 10 drivers accepting AT THE EXACT SAME TIME
  console.log('Simulating 10 drivers accepting simultaneously...');
  
  const acceptPromises = drivers.map(driver => {
    return axios.post(`${API_URL}/rides/${rideId}/accept`, { driverId: driver.id })
      .then(res => ({ driver: driver.name, success: res.data.success, message: res.data.message }))
      .catch(err => ({ driver: driver.name, success: false, message: err.response?.data?.message || err.message }));
  });

  const results = await Promise.all(acceptPromises);

  // 4. Analyze results
  const successfulAccepts = results.filter(r => r.success);
  const failedAccepts = results.filter(r => !r.success);

  console.log('\n--- Simulation Results ---');
  console.log(`Total Drivers Attempted: ${drivers.length}`);
  console.log(`Successful Assignments: ${successfulAccepts.length}`);
  console.log(`Failed/Rejected Assignments: ${failedAccepts.length}`);
  
  if (successfulAccepts.length === 1) {
    console.log(`\n✅ SUCCESS: Only ONE driver was assigned the ride (${successfulAccepts[0].driver}). Concurrency control is working perfectly.`);
  } else {
    console.log(`\n❌ FAILED: ${successfulAccepts.length} drivers were assigned the ride. Race condition detected.`);
  }
}

runSimulation().catch(console.error);
