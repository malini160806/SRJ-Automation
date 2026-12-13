import dns from 'node:dns';

// On this machine, Node's built-in resolver defaults to 127.0.0.1 instead of
// picking up the real DNS server from the network adapter, so it can't resolve
// anything — including the mongodb+srv:// SRV lookup Atlas connection strings
// rely on — even though the OS resolver itself works fine. Only matters when
// something actually needs outbound DNS (e.g. MongoDB Atlas); harmless with a
// local MongoDB connection string.
if (process.env.MONGODB_URI?.startsWith('mongodb+srv://')) {
  dns.setServers(['192.168.1.1', '8.8.8.8', '1.1.1.1']);
}
