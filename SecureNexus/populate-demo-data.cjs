const bcrypt = require('bcrypt');
const { Pool, neonConfig } = require('@neondatabase/serverless');
const ws = require('ws');

neonConfig.webSocketConstructor = ws;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

const adminUsers = [
  // Administrative Sector
  { username: 'admin_alpha', password: 'admin123', rank: 'ADMIN', sector: 'ADMINISTRATIVE' },
  { username: 'admin_beta', password: 'admin123', rank: 'ADMIN', sector: 'ADMINISTRATIVE' },
  { username: 'admin_gamma', password: 'admin123', rank: 'ADMIN', sector: 'ADMINISTRATIVE' },
  
  // Community Sector  
  { username: 'admin_delta', password: 'admin123', rank: 'ADMIN', sector: 'COMMUNITY' },
  { username: 'admin_echo', password: 'admin123', rank: 'ADMIN', sector: 'COMMUNITY' },
  { username: 'admin_foxtrot', password: 'admin123', rank: 'ADMIN', sector: 'COMMUNITY' },
  
  // Defense Sector
  { username: 'admin_golf', password: 'admin123', rank: 'ADMIN', sector: 'DEFENSE' },
  { username: 'admin_hotel', password: 'admin123', rank: 'ADMIN', sector: 'DEFENSE' },
  { username: 'admin_india', password: 'admin123', rank: 'ADMIN', sector: 'DEFENSE' },
];

const workerUsers = [];

// Generate 15 workers per sector (45 total)
const sectorNames = ['ADMINISTRATIVE', 'COMMUNITY', 'DEFENSE'];
const workerNamePrefixes = ['agent', 'tech', 'spec', 'ops', 'unit'];

sectorNames.forEach(sector => {
  for (let i = 1; i <= 15; i++) {
    const prefix = workerNamePrefixes[Math.floor(Math.random() * workerNamePrefixes.length)];
    const suffix = String(i).padStart(2, '0');
    workerUsers.push({
      username: `${prefix}_${sector.toLowerCase()}_${suffix}`,
      password: 'worker123',
      rank: 'WORKER',
      sector: sector
    });
  }
});

const communicationGroups = [
  // Administrative Sector Groups
  { name: 'Administrative Operations', sector: 'ADMINISTRATIVE' },
  { name: 'Resource Management', sector: 'ADMINISTRATIVE' },
  { name: 'Personnel Affairs', sector: 'ADMINISTRATIVE' },
  
  // Community Sector Groups
  { name: 'Community Outreach', sector: 'COMMUNITY' },
  { name: 'Wellness Programs', sector: 'COMMUNITY' },
  { name: 'Social Events', sector: 'COMMUNITY' },
  
  // Defense Sector Groups
  { name: 'Security Operations', sector: 'DEFENSE' },
  { name: 'Threat Assessment', sector: 'DEFENSE' },
  { name: 'Emergency Response', sector: 'DEFENSE' },
];

async function populateData() {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    console.log('Populating demo data...');
    
    // Create admin users
    console.log('Creating admin users...');
    const adminIds = [];
    for (const admin of adminUsers) {
      const hashedPassword = await bcrypt.hash(admin.password, 10);
      const result = await client.query(
        'INSERT INTO users (username, password, rank, sector) VALUES ($1, $2, $3, $4) RETURNING id',
        [admin.username, hashedPassword, admin.rank, admin.sector]
      );
      adminIds.push({ id: result.rows[0].id, sector: admin.sector });
    }
    
    // Create worker users  
    console.log('Creating worker users...');
    for (const worker of workerUsers) {
      const hashedPassword = await bcrypt.hash(worker.password, 10);
      await client.query(
        'INSERT INTO users (username, password, rank, sector) VALUES ($1, $2, $3, $4)',
        [worker.username, hashedPassword, worker.rank, worker.sector]
      );
    }
    
    // Create communication groups and assign admins
    console.log('Creating communication groups...');
    const groupIds = [];
    for (let i = 0; i < communicationGroups.length; i++) {
      const group = communicationGroups[i];
      const sectorAdmins = adminIds.filter(admin => admin.sector === group.sector);
      const assignedAdmin = sectorAdmins[i % sectorAdmins.length];
      
      const result = await client.query(
        'INSERT INTO communication_groups (name, sector, admin_id) VALUES ($1, $2, $3) RETURNING id',
        [group.name, group.sector, assignedAdmin.id]
      );
      groupIds.push({ id: result.rows[0].id, sector: group.sector, adminId: assignedAdmin.id });
    }
    
    // Add some sample messages
    console.log('Adding sample messages...');
    for (const group of groupIds) {
      // Get some workers from this sector
      const sectorWorkers = await client.query(
        'SELECT id FROM users WHERE sector = $1 AND rank = $2 LIMIT 5',
        [group.sector, 'WORKER']
      );
      
      const messages = [
        `Welcome to ${group.sector.toLowerCase()} sector coordination. Please check your task assignments.`,
        `System update: New protocols are now in effect. Review the updated guidelines.`,
        `All personnel report status by end of shift. Compliance is mandatory.`,
      ];
      
      for (let j = 0; j < messages.length; j++) {
        const senderId = j === 0 ? group.adminId : (sectorWorkers.rows[j % sectorWorkers.rows.length]?.id || group.adminId);
        await client.query(
          'INSERT INTO messages (group_id, sender_id, content, sent_at) VALUES ($1, $2, $3, NOW() - INTERVAL \'' + Math.floor(Math.random() * 24) + ' hours\')',
          [group.id, senderId, messages[j]]
        );
      }
    }
    
    // Add some sample tasks
    console.log('Adding sample tasks...');
    for (const group of groupIds) {
      const sectorWorkers = await client.query(
        'SELECT id FROM users WHERE sector = $1 AND rank = $2 LIMIT 10',
        [group.sector, 'WORKER']
      );
      
      const tasks = [
        { title: 'Status Report', description: 'Submit weekly status report with current operational metrics' },
        { title: 'System Maintenance', description: 'Perform routine system checks and maintenance procedures' },
        { title: 'Documentation Review', description: 'Review and update sector-specific documentation' },
      ];
      
      for (let j = 0; j < tasks.length && j < sectorWorkers.rows.length; j++) {
        await client.query(
          'INSERT INTO tasks (title, description, type, assigned_by_id, assigned_to_id, group_id, status, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7, NOW() - INTERVAL \'' + Math.floor(Math.random() * 7) + ' days\')',
          [tasks[j].title, tasks[j].description, 'SECTOR', group.adminId, sectorWorkers.rows[j].id, group.id, 'PENDING']
        );
      }
    }
    
    // Add some activity logs
    console.log('Adding activity logs...');
    const allUsers = await client.query('SELECT id, username, rank FROM users');
    
    const activities = [
      'login', 'logout', 'message_sent', 'task_created', 'task_completed', 'system_access'
    ];
    
    for (let i = 0; i < 50; i++) {
      const user = allUsers.rows[Math.floor(Math.random() * allUsers.rows.length)];
      const action = activities[Math.floor(Math.random() * activities.length)];
      const details = `${action.replace('_', ' ')} by ${user.username}`;
      
      await client.query(
        'INSERT INTO activity_logs (user_id, action, details, ip_address, timestamp) VALUES ($1, $2, $3, $4, NOW() - INTERVAL \'' + Math.floor(Math.random() * 72) + ' hours\')',
        [user.id, action, details, '127.0.0.1']
      );
    }
    
    await client.query('COMMIT');
    console.log('Demo data populated successfully!');
    
    console.log('\nDemo Accounts Created:');
    console.log('Executive Overseer: "Nerd Squadron" / "NerdSquadron#143"');
    console.log('Admin accounts: admin_alpha / admin123, admin_beta / admin123, etc.');
    console.log('Worker accounts: agent_administrative_01 / worker123, etc.');
    
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error populating demo data:', error);
  } finally {
    client.release();
    process.exit();
  }
}

populateData().catch(console.error);