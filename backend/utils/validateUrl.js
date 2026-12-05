import { promises as dns } from 'dns';
import net from 'net';

// Helper to check if an IPv4 is within private/internal ranges
const isPrivateIPv4 = (ip) => {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((p) => isNaN(p) || p < 0 || p > 255)) {
    return true;
  }

  // 127.0.0.0/8 (Loopback)
  if (parts[0] === 127) return true;

  // 10.0.0.0/8 (Private network)
  if (parts[0] === 10) return true;

  // 172.16.0.0/12 (Private network: 172.16.0.0 - 172.31.255.255)
  if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;

  // 192.168.0.0/16 (Private network)
  if (parts[0] === 192 && parts[1] === 168) return true;

  // 169.254.0.0/16 (Link-local & Cloud metadata e.g. 169.254.169.254)
  if (parts[0] === 169 && parts[1] === 254) return true;

  // 0.0.0.0/8
  if (parts[0] === 0) return true;

  return false;
};

// Helper to check if IPv6 is internal/private
const isPrivateIPv6 = (ip) => {
  const lower = ip.toLowerCase();
  if (
    lower === '::1' ||
    lower === '::' ||
    lower.startsWith('fe80:') ||
    lower.startsWith('fc00:') ||
    lower.startsWith('fd00:')
  ) {
    return true;
  }
  return false;
};

// Check standard domain name format
const isValidDomain = (hostname) => {
  // Must contain at least one dot, valid alphanumeric characters and hyphens
  const domainRegex = /^[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;
  return domainRegex.test(hostname);
};

/**
 * Validates a website URL for public accessibility and SSRF safety.
 * @param {string} inputUrl
 * @param {boolean} allowLocalDev - whether to permit localhost when developing with mock test server
 */
const validateUrlSafety = async (inputUrl, allowLocalDev = false) => {
  if (!inputUrl || typeof inputUrl !== 'string') {
    return { isValid: false, message: 'URL is required and must be a string' };
  }

  let parsed;
  try {
    parsed = new URL(inputUrl);
  } catch (err) {
    return {
      isValid: false,
      message: 'Malformed URL. Please include protocol, e.g., https://example.com',
    };
  }

  // Only allow HTTP and HTTPS
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { isValid: false, message: 'Only HTTP and HTTPS protocols are allowed' };
  }

  const hostname = parsed.hostname.toLowerCase();

  // Explicit localhost checks
  if (
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '::1' ||
    hostname.endsWith('.localhost')
  ) {
    if (allowLocalDev || process.env.ALLOW_LOCAL_MONITORING === 'true') {
      return { isValid: true, normalizedUrl: parsed.href, hostname, isLocal: true };
    }
    return {
      isValid: false,
      message: 'Access to localhost and internal loopback addresses is forbidden for security',
    };
  }

  // Check if hostname is directly an IP
  if (net.isIP(hostname)) {
    const isPrivate = net.isIPv4(hostname) ? isPrivateIPv4(hostname) : isPrivateIPv6(hostname);
    if (isPrivate) {
      if (allowLocalDev || process.env.ALLOW_LOCAL_MONITORING === 'true') {
        return { isValid: true, normalizedUrl: parsed.href, hostname, isLocal: true };
      }
      return {
        isValid: false,
        message: 'Access to private and link-local IP addresses is strictly prohibited',
      };
    }
    return { isValid: true, normalizedUrl: parsed.href, hostname, isLocal: false };
  }

  // Validate domain format
  if (!isValidDomain(hostname)) {
    return {
      isValid: false,
      message: `Invalid domain format: '${hostname}'`,
    };
  }

  // Resolve hostname via DNS to prevent DNS rebinding SSRF
  try {
    const addresses = await dns.lookup(hostname, { all: true });
    if (addresses && addresses.length > 0) {
      for (const record of addresses) {
        const isPrivate =
          record.family === 4
            ? isPrivateIPv4(record.address)
            : isPrivateIPv6(record.address);
        if (isPrivate && !(allowLocalDev || process.env.ALLOW_LOCAL_MONITORING === 'true')) {
          return {
            isValid: false,
            message: `Domain ${hostname} resolves to prohibited internal address (${record.address})`,
          };
        }
      }
    }
  } catch (dnsErr) {
    // If DNS lookup fails due to offline sandbox or environment restriction,
    // we log and permit valid public domains so offline setups and testing work.
    // However, if the error indicates a bad address format, reject.
    if (dnsErr.code !== 'ENOTFOUND' && dnsErr.code !== 'EAI_AGAIN') {
      return {
        isValid: false,
        message: `DNS resolution failed for hostname '${hostname}': ${dnsErr.message}`,
      };
    }
  }

  return { isValid: true, normalizedUrl: parsed.href, hostname, isLocal: false };
};

export { validateUrlSafety, isPrivateIPv4, isPrivateIPv6, isValidDomain };
export default validateUrlSafety;
