import mongoose from 'mongoose';
import User from '../models/User.js';
import Website from '../models/Website.js';
import { validateUrlSafety } from '../utils/validateUrl.js';

async function testWebsiteCRUD() {
  console.log('--- Testing Website Model & CRUD Operations ---');

  const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/monitoring_db';
  await mongoose.connect(mongoUri);
  await Website.deleteMany({ url: 'https://example.com/' });
  await Website.init(); // Wait for unique indexes to build in MongoDB

  // Clean test user and test websites
  const testEmail = 'crud_test_user@example.com';
  await User.deleteOne({ email: testEmail });
  const user = await User.create({
    name: 'CRUD Tester',
    email: testEmail,
    password: 'password123',
  });
  console.log(`[PASS] Created test user: ${user._id}`);

  // Test adding website
  const siteUrl = 'https://example.com';
  const val = await validateUrlSafety(siteUrl);
  if (!val.isValid) throw new Error('Validation failed');

  const site = await Website.create({
    userId: user._id,
    name: 'Example Domain',
    url: val.normalizedUrl,
    description: 'Test public site',
    monitoringInterval: 60,
  });
  console.log(`[PASS] Created website: ${site._id} -> ${site.name} (${site.url})`);

  // Test duplicate rejection
  let duplicateBlocked = false;
  try {
    await Website.create({
      userId: user._id,
      name: 'Duplicate Domain',
      url: val.normalizedUrl,
    });
  } catch (err) {
    duplicateBlocked = true;
  }
  if (!duplicateBlocked) throw new Error('Failed to block duplicate URL for user');
  console.log('[PASS] Duplicate URL blocked for same user successfully');

  // Test query and filter
  const found = await Website.find({ userId: user._id, name: { $regex: 'Example', $options: 'i' } });
  if (found.length !== 1) throw new Error('Search query failed');
  console.log(`[PASS] Search by name matched: ${found[0].name}`);

  // Test update
  site.monitoringInterval = 120;
  site.description = 'Updated description';
  await site.save();
  const updated = await Website.findById(site._id);
  if (updated.monitoringInterval !== 120) throw new Error('Update failed');
  console.log('[PASS] Website updated successfully');

  // Test deletion
  await Website.deleteOne({ _id: site._id });
  const deleted = await Website.findById(site._id);
  if (deleted !== null) throw new Error('Deletion failed');
  console.log('[PASS] Website deleted successfully');

  // Clean up user
  await User.deleteOne({ _id: user._id });
  await mongoose.disconnect();
  console.log('All Website CRUD integration tests PASSED!\n');
}

testWebsiteCRUD().catch((err) => {
  console.error('[FAIL]', err);
  process.exit(1);
});
