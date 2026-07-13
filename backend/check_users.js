import dbConnect from './src/config/dbConnect.js';
import User from './src/models/user.model.js';

async function checkUsers() {
  try {
    await dbConnect();
    const users = await User.find({}, 'username email firstName lastName');
    console.log('--- Total Users in DB:', users.length);
    console.log(JSON.stringify(users, null, 2));
    process.exit(0);
  } catch (error) {
    console.error('Error checking users:', error);
    process.exit(1);
  }
}

checkUsers();
